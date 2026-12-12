"""Bounded tensor inspection. Slice on the source device before copying values."""
import math
import types


def clean(value):
    if isinstance(value, (list, tuple)):
        return [clean(v) for v in value]
    if isinstance(value, complex):
        return str(value)
    if isinstance(value, float) and not math.isfinite(value):
        return str(value)
    if isinstance(value, int) and not isinstance(value, bool) and abs(value) > 2**53 - 1:
        # JavaScript numbers cannot represent int64 values exactly past this point.
        return str(value)
    if value is None or isinstance(value, (str, bool, int, float)):
        return value
    return str(value)


def tensor_kind(value):
    # Do not import torch into a plain Python session just to inspect a scalar.
    import sys
    torch = sys.modules.get("torch")
    numpy = sys.modules.get("numpy")
    if torch is not None and isinstance(value, torch.Tensor):
        return "torch"
    if numpy is not None and isinstance(value, numpy.ndarray):
        return "numpy"
    return None


def describe(value):
    kind = tensor_kind(value)
    if kind:
        try:
            shape = list(value.shape)
            result = dict(kind=kind, type=type(value).__name__, shape=shape,
                          dtype=str(value.dtype).removeprefix("torch."),
                          device=str(value.device) if kind == "torch" else "cpu",
                          numel=math.prod(shape), requires_grad=bool(getattr(value, "requires_grad", False)))
            if kind == "torch":
                result["layout"] = str(value.layout).removeprefix("torch.")
                result["stride"] = list(value.stride()) if result["layout"] == "strided" else None
            return result
        except Exception as exc:
            return {"kind": kind, "type": type(value).__name__, "error": str(exc)}
    if value is None or type(value) in (int, float, bool, str, complex):
        preview = repr(value)[:500]
    elif type(value) in (list, tuple, dict, set, frozenset):
        # Avoid invoking arbitrary user __repr__ methods during automatic watches.
        preview = f"{type(value).__name__} · {len(value)} items"
    elif isinstance(value, types.FunctionType):
        preview = f"function {value.__name__}"
    else:
        preview = f"<{type(value).__name__}>"
    return {"kind": "python", "type": type(value).__name__, "preview": preview}


def namespace(globals_, locals_):
    values = dict(globals_)
    values.update(locals_)
    return {k: v for k, v in values.items()
            if not k.startswith("__") and not isinstance(v, types.ModuleType)}


def variables(globals_, locals_):
    values = namespace(globals_, locals_)
    result = []
    for name, value in list(values.items())[:200]:
        try:
            item = describe(value)
            item.update(name=name, scope="local" if name in locals_ and locals_ is not globals_ else "global")
            result.append(item)
        except Exception:
            result.append({"name": name, "kind": "python", "preview": "<inspection unavailable>"})
    return result


def values_list(value, kind):
    if kind == "torch":
        value = value.detach()
        if value.is_quantized:
            value = value.dequantize()
        value = value.cpu()
    return clean(value.tolist())


def inspect_value(value, options=None):
    options = options or {}
    result = describe(value)
    kind = result["kind"]
    if kind == "python":
        # repr is explicitly requested here, unlike automatic watches.
        result["value"] = repr(value)[:12000]
        return result
    if "shape" not in result:
        return result
    shape = result["shape"]
    rank = len(shape)
    if kind == "torch" and (result["device"] == "meta" or result.get("layout") != "strided"):
        result["notice"] = "Shape is available. Values require a materialized, strided tensor; inspect t.to_dense() for a small sparse tensor."
        return result
    if not rank:
        result.update(values=[[values_list(value, kind)]], row_axis=None, col_axis=None,
                      fixed=[], row_start=0, col_start=0, rows=1, cols=1)
        return result
    row_axis = int(options.get("row_axis", rank - 2)) if rank > 1 else None
    col_axis = int(options.get("col_axis", rank - 1))
    if col_axis not in range(rank) or (rank > 1 and (row_axis not in range(rank) or row_axis == col_axis)):
        raise ValueError("Choose two different valid axes.")
    supplied = options.get("fixed", [])
    fixed = [max(0, min(int(supplied[i]) if i < len(supplied) else 0, max(0, n - 1))) for i, n in enumerate(shape)]
    rows = shape[row_axis] if row_axis is not None else 1
    cols = shape[col_axis]
    row_start = max(0, min(int(options.get("row_start", 0)), max(0, rows - 1)))
    col_start = max(0, min(int(options.get("col_start", 0)), max(0, cols - 1)))
    limit = max(1, min(int(options.get("limit", 16)), 32))

    def plane(at):
        if any(n == 0 for n in shape):
            return []
        index = [slice(row_start, row_start + limit) if i == row_axis else
                 slice(col_start, col_start + limit) if i == col_axis else at[i] for i in range(rank)]
        selected = value[tuple(index)]
        if row_axis is not None and row_axis > col_axis:
            selected = selected.transpose(0, 1) if kind == "torch" else selected.T
        data = values_list(selected, kind)
        return [data] if rank == 1 else data

    result.update(values=plane(fixed), row_axis=row_axis, col_axis=col_axis, fixed=fixed,
                  rows=rows, cols=cols, row_start=row_start, col_start=col_start)
    depth_axes = [i for i in range(rank) if i not in (row_axis, col_axis)]
    if depth_axes and not any(n == 0 for n in shape):
        depth_axis = depth_axes[-1]
        start = max(0, min(fixed[depth_axis] - 1, shape[depth_axis] - 3))
        layers = []
        for z in range(start, min(shape[depth_axis], start + 3)):
            at = fixed.copy()
            at[depth_axis] = z
            layers.append({"index": z, "values": plane(at)})
        result.update(depth_axis=depth_axis, layers=layers)
    result["partial"] = rows > limit or cols > limit or rank > 2
    return result
