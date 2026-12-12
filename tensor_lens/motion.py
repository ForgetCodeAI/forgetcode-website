"""Bounded coordinate mappings for recorded, value-preserving tensor operations.

Mappings use operator arguments and actual input/output shapes, never value matching.
Only these semantics are animated; other operators retain the ordinary trace view.
"""

import math

from tensor_lens.inspection import clean

MAX_CELLS = 48
RESHAPES = {
    "aten.view.default",
    "aten._unsafe_view.default",
    "aten.reshape.default",
    "aten._reshape_alias.default",
    "aten.view_copy.default",
    "aten.unsqueeze.default",
    "aten.squeeze.default",
    "aten.squeeze.dim",
    "aten.squeeze.dims",
}


def coordinates(shape, limit):
    # Avoid product(range(huge_dimension)): itertools.product materializes its pools.
    count = min(math.prod(shape), limit)
    return [unravel(i, shape) for i in range(count)]


def unravel(offset, shape):
    coord = [0] * len(shape)
    for axis in range(len(shape) - 1, -1, -1):
        offset, coord[axis] = divmod(offset, shape[axis])
    return coord


def ravel(coord, shape):
    offset = 0
    for index, size in zip(coord, shape):
        offset = offset * size + index
    return offset


def coordinate_rule(op, source, target, parameters):
    """Return kind, explanation, and the output-coordinate → input-coordinate map."""
    rank = len(source)
    if op in RESHAPES and math.prod(source) == math.prod(target):
        return (
            "reshape",
            "Keep the logical element order; regroup it into the new shape.",
            lambda c: unravel(ravel(c, target), source),
            lambda c: unravel(ravel(c, source), target),
        )
    if op in {"aten.transpose.int", "aten.permute.default", "aten.t.default"}:
        order = list(range(rank))
        if op == "aten.permute.default":
            order = [d % rank for d in parameters["dims"]]
        elif op == "aten.t.default":
            order = order[::-1]
        else:
            a, b = parameters["dim0"] % rank, parameters["dim1"] % rank
            order[a], order[b] = order[b], order[a]
        if sorted(order) != list(range(rank)) or [source[d] for d in order] != target:
            return None

        def transpose(c):
            result = [0] * rank
            for axis, old_axis in enumerate(order):
                result[old_axis] = c[axis]
            return result

        return (
            "transpose",
            f"Output axes follow input axes {order}. Each tile keeps its value.",
            transpose,
            lambda c: [c[d] for d in order],
        )
    if op == "aten.slice.Tensor":
        dim = parameters.get("dim", 0) % rank
        start, end, step = slice(
            int(parameters["start"]) if parameters.get("start") is not None else None,
            int(parameters["end"]) if parameters.get("end") is not None else None,
            int(parameters.get("step", 1)),
        ).indices(source[dim])
        if step <= 0:
            return None

        def sliced(c):
            result = list(c)
            result[dim] = start + c[dim] * step
            return result

        def destination(c):
            if not start <= c[dim] < end or (c[dim] - start) % step:
                return None
            result = list(c)
            result[dim] = (c[dim] - start) // step
            return result

        return (
            "slice",
            f"Keep axis {dim} positions {start}:{end}:{step}; pack the selected cells into the result.",
            sliced,
            destination,
        )
    if op == "aten.select.int":
        dim = parameters["dim"] % rank
        index = parameters["index"] % source[dim]

        def selected(c):
            result = list(c)
            result.insert(dim, index)
            return result

        def destination(c):
            return list(c[:dim]) + list(c[dim + 1 :]) if c[dim] == index else None

        return (
            "slice",
            f"Select index {index} on axis {dim}. That axis disappears from the result.",
            selected,
            destination,
        )
    return None


def capture_motion(op, source, result, parameters, shared_storage=False):
    """Called after the real operator, with tracing/dispatch modes suspended.

    These supported operations do not mutate their inputs. Sample the actual values
    by coordinates, bounded before copying to CPU. Do not flatten a large tensor.
    """
    if not hasattr(source, "shape") or not hasattr(result, "shape"):
        return None
    before, after = list(source.shape), list(result.shape)
    rule = coordinate_rule(op, before, after, parameters)
    if rule is None:
        return None
    kind, explanation, inverse, forward = rule
    base = dict(
        kind=kind,
        input_shape=before,
        output_shape=after,
        shared_storage=shared_storage,
        explanation=explanation,
    )
    if (
        str(source.layout) != "torch.strided"
        or source.device.type == "meta"
        or result.device.type == "meta"
    ):
        return dict(
            base,
            cells=[],
            notice="Animation unavailable: this tensor has no readable dense values.",
        )
    source_count, target_count = math.prod(before), math.prod(after)
    target_limit = MAX_CELLS if max(source_count, target_count) <= MAX_CELLS else 24
    destinations = coordinates(after, target_limit)
    routes = {tuple(inverse(coord)): coord for coord in destinations}
    context = coordinates(before, MAX_CELLS if source_count <= MAX_CELLS else 12)
    origins = list(routes)
    origins.extend(tuple(c) for c in context if tuple(c) not in routes)
    origins = sorted(origins[:MAX_CELLS], key=lambda c: ravel(c, before))
    # Context cells may also survive outside the initial output window. Include
    # their real destinations instead of incorrectly fading them as discarded.
    routes = {origin: forward(origin) for origin in origins}
    destinations = [c for c in routes.values() if c is not None]
    for origin in origins:
        if len(origin) != len(before) or any(
            i < 0 or i >= n for i, n in zip(origin, before)
        ):
            return dict(
                base,
                cells=[],
                notice="Animation unavailable: coordinate mapping did not match the tensor.",
            )

    def values_at(tensor, coords):
        if not coords:
            return []
        x = tensor.detach()
        if not x.shape:
            return [clean(x.cpu().item())]
        # One small gather and device transfer, including non-contiguous tensors.
        import torch

        index = tuple(
            torch.tensor([c[d] for c in coords], dtype=torch.long, device=x.device)
            for d in range(x.ndim)
        )
        sampled = x[index]
        if sampled.is_quantized:
            sampled = sampled.dequantize()
        return clean(sampled.cpu().tolist())

    try:
        input_values = values_at(source, origins)
        output_values = values_at(result, destinations)
        outputs = {tuple(c): v for c, v in zip(destinations, output_values)}
        cells = []
        for origin, value in zip(origins, input_values):
            destination = routes.get(origin)
            if destination is not None and value != outputs[tuple(destination)]:
                return dict(
                    base,
                    cells=[],
                    notice="Animation unavailable: recorded input and output values disagree.",
                )
            cells.append(
                dict(
                    id="cell:" + ",".join(map(str, origin)),
                    source=list(origin),
                    target=destination,
                    value=value,
                )
            )
        return dict(
            base,
            cells=cells,
            input_count=source_count,
            output_count=target_count,
            partial_input=len(origins) < source_count,
            partial_output=len(destinations) < target_count,
            notice="Empty result: no cells are selected." if not target_count else "",
        )
    except Exception as exc:
        return dict(
            base,
            cells=[],
            notice=f"Animation values unavailable: {type(exc).__name__}.",
        )
