"""Format source with Black without executing it or touching files."""
import ast
import subprocess
import sys


def format_python(source, breakpoints=None):
    if not isinstance(source, str) or len(source) > 100000:
        raise ValueError('Source must be text and at most 100,000 characters.')
    points = breakpoints or []
    if not isinstance(points, list) or len(points) > 10000 or any(type(n) is not int or n < 1 for n in points):
        raise ValueError('Breakpoints must be a list of positive line numbers.')
    try:
        result = subprocess.run(
            [sys.executable, '-m', 'black', '--quiet', '--line-length', '88', '-'],
            input=source, text=True, capture_output=True, timeout=10,
        )
    except subprocess.TimeoutExpired as exc:
        raise ValueError('Formatting took too long. Your source was not changed.') from exc
    if result.returncode:
        raise ValueError(result.stderr.strip()[:1500] or 'Python could not be formatted.')
    formatted = result.stdout
    if formatted == source:
        return {'code': source, 'changed': False, 'breakpoints': points, 'dropped': 0}
    # AST structure is stable under Black. Move statement breakpoints with their code.
    before = [n for n in ast.walk(ast.parse(source)) if isinstance(n, ast.stmt)]
    after = [n for n in ast.walk(ast.parse(formatted)) if isinstance(n, ast.stmt)]
    mapping = {}
    if len(before) == len(after):
        for old, new in zip(before, after):
            if type(old) is type(new):
                mapping.setdefault(old.lineno, new.lineno)
    moved = sorted({mapping[n] for n in points if n in mapping})
    return {'code': formatted, 'changed': True, 'breakpoints': moved,
            'dropped': sum(n not in mapping for n in points)}
