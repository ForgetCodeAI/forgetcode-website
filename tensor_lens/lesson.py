"""Source-owned narration and bounded AST context. No code is evaluated here."""
import ast
import io
import tokenize


def base_name(node):
    while isinstance(node, (ast.Attribute, ast.Subscript)):
        node = node.value
    return node.id if isinstance(node, ast.Name) else None


def targets(node):
    result = []
    for child in ast.walk(node):
        if isinstance(child, (ast.Name, ast.Attribute, ast.Subscript)) and isinstance(getattr(child, "ctx", None), ast.Store):
            name = base_name(child)
            if name and name not in result:
                result.append(name)
    if isinstance(node, ast.Expr) and isinstance(node.value, ast.Call):
        name = base_name(node.value.func)
        if name:
            result.append(name)
    return result


def basic_description(node):
    if isinstance(node, (ast.Import, ast.ImportFrom)):
        names = node.module if isinstance(node, ast.ImportFrom) else ', '.join(n.name for n in node.names)
        return f"Import {names} so its definitions are available to this program."
    if isinstance(node, (ast.Assign, ast.AnnAssign, ast.AugAssign)):
        names = ', '.join(targets(node)) or 'the selected target'
        value = node.value
        if isinstance(value, ast.BinOp) and isinstance(value.op, ast.MatMult):
            return f"Multiply the matrices and store the result in {names}. Watch how the output shape changes."
        if isinstance(value, ast.Subscript):
            return f"Select a slice from the existing value and store it in {names}."
        if isinstance(value, ast.Call):
            func = ast.unparse(value.func)
            return f"Call {func} and assign the result to {names}. The inspector will show the value after this operation."
        return f"Evaluate this expression and update {names}."
    if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
        return f"Define the function {node.name}. Its body will execute when the function is called."
    if isinstance(node, ast.ClassDef):
        return f"Define the class {node.name}."
    if isinstance(node, (ast.For, ast.AsyncFor)):
        return f"Take the next item in the loop and assign it to {ast.unparse(node.target)}."
    if isinstance(node, ast.While):
        return "Check the loop condition to decide whether to repeat the body."
    if isinstance(node, ast.If):
        return "Evaluate this condition and follow the matching branch."
    if isinstance(node, ast.Return):
        return "Return this result to the calling function."
    if isinstance(node, ast.Expr) and isinstance(node.value, ast.Call):
        func = ast.unparse(node.value.func)
        return "Write these values to the output." if func == "print" else f"Call {func}."
    if isinstance(node, ast.Raise):
        return "Raise an exception. Execution will continue in a matching handler, if one exists."
    return f"Execute this {type(node).__name__.lower()} statement."


def animation_recipe(node):
    """Recognize a small teaching vocabulary without evaluating source expressions."""
    if isinstance(node, (ast.Import, ast.ImportFrom)):
        return {'operations': [{'kind': 'import', 'module': node.module if isinstance(node, ast.ImportFrom) else None,
            'bindings': [{'name': n.name, 'local': n.asname or (n.name.split('.')[0] if isinstance(node, ast.Import) else n.name)} for n in node.names[:8]]}], 'illustrative': True}
    value = getattr(node, 'value', None)
    if isinstance(node, ast.Expr) and isinstance(value, ast.Call) and isinstance(value.func, ast.Name) and value.func.id == 'print':
        return {'operations': [{'kind': 'print', 'arguments': [ast.unparse(a)[:160] for a in value.args[:8]]}], 'illustrative': False}
    operations = []
    def visit(expr):
        if isinstance(expr, ast.Call) and isinstance(expr.func, ast.Attribute):
            visit(expr.func.value)
            name = expr.func.attr
            if name in {'arange', 'reshape', 'view', 'transpose', 'permute', 'unsqueeze', 'repeat', 'matmul'}:
                args = []
                for arg in expr.args[:8]:
                    try:
                        literal = ast.literal_eval(arg)
                    except (ValueError, TypeError, SyntaxError, MemoryError, RecursionError):
                        literal = None
                    if isinstance(literal, (list, tuple)):
                        literal = list(literal)[:8]
                        if not all(type(x) is int and abs(x) <= 1000000 for x in literal):
                            literal = None
                    elif type(literal) not in (int, float) or abs(literal) > 1000000:
                        literal = None
                    args.append(literal)
                root = expr.func.value
                while isinstance(root, ast.Call) and isinstance(root.func, ast.Attribute):
                    root = root.func.value
                operations.append({'kind': name, 'args': args, 'source': root.id if isinstance(root, ast.Name) else None})
        elif isinstance(expr, ast.BinOp) and isinstance(expr.op, ast.MatMult):
            operations.append({'kind': 'matmul', 'args': []})
    if isinstance(value, ast.Subscript):
        selectors = []
        parts = value.slice.elts if isinstance(value.slice, ast.Tuple) else [value.slice]
        for part in parts[:8]:
            if isinstance(part, ast.Slice):
                bounds = []
                for bound in (part.lower, part.upper, part.step):
                    try:
                        n = ast.literal_eval(bound) if bound else None
                    except (ValueError, TypeError):
                        n = 'dynamic'
                    bounds.append(n if n is None or type(n) is int else 'dynamic')
                selectors.append({'type': 'slice', 'bounds': bounds})
            else:
                try:
                    n = ast.literal_eval(part)
                except (ValueError, TypeError):
                    n = None
                selectors.append({'type': 'index', 'index': n if type(n) is int else None})
        operations.append({'kind': 'slice', 'selectors': selectors, 'source': base_name(value.value),
                           'label': ast.unparse(value.slice)[:100]})
    else:
        visit(value)
    return {'operations': operations[:6], 'illustrative': True} if operations else None


class Lesson:
    def __init__(self, source):
        self.notes = {}
        self.lines = {}
        self.ordered = []
        tree = ast.parse(source)
        comments = {}
        for item in tokenize.generate_tokens(io.StringIO(source).readline):
            if item.type == tokenize.COMMENT and item.string.startswith("# explain:"):
                comments[item.start[0]] = item.string[len("# explain:"):].strip()[:1200]
        source_lines = source.splitlines()
        statements = sorted((n for n in ast.walk(tree) if isinstance(n, ast.stmt)), key=lambda n: n.lineno)
        for node in statements:
            end = getattr(node, 'end_lineno', node.lineno)
            # Compound statements own only their header; child statements get their own note.
            if hasattr(node, 'body'):
                end = node.body[0].lineno - 1 if node.body else node.lineno
            note = comments.get(node.lineno)
            if not note and not hasattr(node, "body"):
                note = next((comments[line] for line in range(node.lineno + 1, end + 1) if line in comments), None)
            if not note:
                i = node.lineno - 1
                while i > 0 and (not source_lines[i-1].strip() or source_lines[i-1].lstrip().startswith('#')):
                    if i in comments:
                        note = comments[i]
                        break
                    i -= 1
            references = list(dict.fromkeys(n.id for n in ast.walk(node) if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Load)))
            data = {"id": node.lineno, "line": node.lineno, "end_line": end,
                    "text": note or basic_description(node), "origin": "source" if note else "basic",
                    "targets": targets(node) if not hasattr(node, 'body') else [],
                    "references": references[:30],
                    "assignments": targets(node) if isinstance(node, (ast.Assign, ast.AnnAssign, ast.AugAssign)) else []}
            data['animation'] = animation_recipe(node)
            if not data['animation']:
                inputs = ['Control flow'] if hasattr(node, 'body') else references[:3]
                outputs = data['targets'][:3]
                if isinstance(node, (ast.Import, ast.ImportFrom)):
                    inputs = ['Python']; outputs = [n.asname or n.name for n in node.names][:3]
                elif isinstance(node, ast.Expr) and isinstance(node.value, ast.Call) and isinstance(node.value.func, ast.Name) and node.value.func.id == 'print':
                    inputs = [n for n in inputs if n != 'print']; outputs = ['Output']
                data['animation'] = {'operations': [{'kind': 'flow', 'inputs': inputs or ['Expression'],
                    'outputs': outputs or [type(node).__name__], 'label': basic_description(node)}], 'illustrative': True}

            self.notes[node.lineno] = data
            self.ordered.append(data)
            for line in range(node.lineno, end + 1):
                self.lines[line] = data

    def at(self, line):
        return self.lines.get(line)

    def public(self):
        return self.ordered
