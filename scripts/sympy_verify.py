#!/usr/bin/env python3
"""Independent SymPy check for a DeltaMu corpus.

Expressions are parsed with sympy.parsing.sympy_parser.parse_expr, an explicit
local dictionary, and a short list of transformations. Names that are not in
that dictionary are rejected.
"""

from __future__ import annotations

import json
import math
import re
import string
import sys
from collections import Counter

import sympy
from sympy import (
    Abs,
    E,
    Float,
    I,
    Integer,
    Lambda,
    Rational,
    Symbol,
    cos,
    exp,
    log,
    oo,
    pi,
    sin,
    sqrt,
    tan,
)
from sympy.parsing.sympy_parser import auto_number, convert_xor, parse_expr, rationalize

TRANSFORMS = (convert_xor, auto_number, rationalize)
SAMPLES = (0.73, 1.37, 2.41, 3.19, -0.83, -1.61, -2.29)
FUNCS = ("sqrt", "sin", "cos", "tan", "log", "ln", "exp", "abs")
MATH_WORDS = {"pi", "e", "i", "sin", "cos", "tan", "ln", "log", "exp", "sqrt", "abs", "oo", "infinity"}
LABELS = {
    "parallel",
    "perpendicular",
    "acute",
    "obtuse",
    "right",
    "even",
    "odd",
    "yes",
    "no",
    "true",
    "false",
    "intersect",
    "intersecting",
    "coincident",
    "increasing",
    "decreasing",
    "positive",
    "negative",
    "maximum",
    "minimum",
    "horizontal",
    "vertical",
    "congruent",
    "similar",
    "scalene",
    "isosceles",
    "equilateral",
    "prime",
    "composite",
    "rational",
    "irrational",
    "undefined",
    "none",
    "both",
    "neither",
    "function",
    "relation",
    "dependent",
    "independent",
    "linear",
    "quadratic",
    "constant",
    "always",
    "never",
    "sometimes",
}
FLIP = {">": "<", "<": ">", ">=": "<=", "<=": ">="}
INEQ_OPS = (">=", "<=", ">", "<")
UNIT_RE = re.compile(
    r"\s*(?:dollars?|mph|miles?|cm\^?2|cm2|cm|degrees?|deg|/hr)$",
    re.IGNORECASE,
)
MIXED_RE = re.compile(r"(^|[^\d.])([+-]?)(\d+)\s+(\d+)\s*/\s*(\d+)")
MATRIX_RE = re.compile(
    r"\\begin\{([pb])matrix\}(.*?)\\end\{\1matrix\}",
    re.DOTALL,
)
THOUSANDS_RE = re.compile(r"-?\d{1,3}(?:,\d{3})+")
PEEL_RE = re.compile(r"^[a-z]\s*=\s*")
LABEL_RE = re.compile(r"^[a-z]+(?:[ -][a-z]+)*$")


def build_local() -> dict:
    local: dict = {}
    for letter in string.ascii_lowercase:
        local[letter] = Symbol(letter)
    local["e"] = E
    local["i"] = I
    local["pi"] = pi
    local["sqrt"] = sqrt
    local["sin"] = sin
    local["cos"] = cos
    local["tan"] = tan
    local["exp"] = exp
    local["abs"] = Abs
    local["ln"] = log
    local["log"] = Lambda(local["x"], log(local["x"], 10))
    return local


LOCAL = build_local()
GLOBAL = {"Integer": Integer, "Float": Float, "Rational": Rational}


def read_brace(text: str, open_at: int) -> tuple[str, int] | None:
    if open_at >= len(text) or text[open_at] != "{":
        return None
    depth = 0
    for index in range(open_at, len(text)):
        char = text[index]
        if char == "{":
            depth += 1
        elif char == "}":
            depth -= 1
            if depth == 0:
                return text[open_at + 1 : index], index + 1
    return None


def replace_latex(text: str) -> str:
    out: list[str] = []
    index = 0
    while index < len(text):
        if text.startswith("\\dfrac", index) or text.startswith("\\frac", index):
            jump = 6 if text.startswith("\\dfrac", index) else 5
            numerator = read_brace(text, index + jump)
            denominator = read_brace(text, numerator[1]) if numerator else None
            if numerator and denominator:
                out.append(f"({replace_latex(numerator[0])})/({replace_latex(denominator[0])})")
                index = denominator[1]
                continue
        if text.startswith("\\sqrt", index):
            body = read_brace(text, index + 5)
            if body:
                out.append(f"sqrt({replace_latex(body[0])})")
                index = body[1]
                continue
            out.append("sqrt")
            index += 5
            continue
        if text.startswith("\\times", index):
            out.append("*")
            index += 6
            continue
        if text.startswith("\\cdot", index):
            out.append("*")
            index += 5
            continue
        if text.startswith("\\div", index):
            out.append("/")
            index += 4
            continue
        if text.startswith("\\pi", index):
            out.append("pi")
            index += 3
            continue
        if text.startswith("\\left", index):
            index += 5
            continue
        if text.startswith("\\right", index):
            index += 6
            continue
        if text.startswith("\\text", index):
            body = read_brace(text, index + 5)
            if body:
                out.append(body[0])
                index = body[1]
                continue
        if text[index] == "^" and index + 1 < len(text) and text[index + 1] == "{":
            body = read_brace(text, index + 1)
            if body:
                out.append(f"**({replace_latex(body[0])})")
                index = body[1]
                continue
        if text[index] == "\\" and index + 1 < len(text) and text[index + 1] in " ,;:!":
            index += 2
            continue
        out.append(text[index])
        index += 1
    return "".join(out)


def replace_radicals(text: str) -> str:
    out: list[str] = []
    index = 0
    while index < len(text):
        if text[index] != "√":
            out.append(text[index])
            index += 1
            continue
        index += 1
        while index < len(text) and text[index].isspace():
            index += 1
        if index < len(text) and text[index] == "(":
            depth = 0
            end = index
            while end < len(text):
                if text[end] == "(":
                    depth += 1
                elif text[end] == ")":
                    depth -= 1
                    if depth == 0:
                        end += 1
                        break
                end += 1
            inner = text[index + 1 : end - 1]
            out.append(f"sqrt({replace_radicals(inner)})")
            index = end
            continue
        if index < len(text) and (text[index].isdigit() or text[index] == "."):
            end = index
            while end < len(text) and (text[end].isdigit() or text[end] == "."):
                end += 1
            out.append(f"sqrt({text[index:end]})")
            index = end
            continue
        if index < len(text) and text[index].isalpha():
            out.append(f"sqrt({text[index]})")
            index += 1
            continue
        out.append("sqrt")
    return "".join(out)


def replace_mixed(text: str) -> str:
    def repl(match: re.Match[str]) -> str:
        prefix, sign, whole, num, den = match.groups()
        body = f"({whole}+{num}/{den})"
        if sign == "-":
            return f"{prefix}-{body}"
        if sign == "+":
            return f"{prefix}+{body}"
        return f"{prefix}{body}"

    return MIXED_RE.sub(repl, text)


def split_identifiers(text: str) -> str:
    """Turn `2xh` into `2x*h` while leaving `pi`, `sin`, and `sqrt` intact."""
    known = tuple(sorted((*FUNCS, "pi"), key=len, reverse=True))
    out: list[str] = []
    index = 0
    while index < len(text):
        if text[index].isalpha():
            word = next((name for name in known if text.startswith(name, index)), None)
            if word:
                out.append(word)
                index += len(word)
                continue
            out.append(text[index])
            if index + 1 < len(text) and text[index + 1].isalpha():
                out.append("*")
            index += 1
            continue
        out.append(text[index])
        index += 1
    return "".join(out)


def implicit_mul(text: str) -> str:
    text = split_identifiers(text)
    text = re.sub(r"(\d)\s*(?=[a-z(])", r"\1*", text)
    text = re.sub(r"(\))\s*(?=[0-9a-z(])", r"\1*", text)
    text = re.sub(r"([a-z])\s*(?=\d)", r"\1*", text)
    text = re.sub(r"([a-z])\s*(?=\()", r"\1*", text)
    for name in FUNCS:
        text = text.replace(f"{name}*(", f"{name}(")
    return text


def clean_surface(raw: str) -> str:
    text = raw.strip()
    text = (
        text.replace("−", "-")
        .replace("–", "-")
        .replace("—", "-")
        .replace("≥", ">=")
        .replace("≤", "<=")
        .replace("×", "*")
        .replace("·", "*")
        .replace("⋅", "*")
        .replace("÷", "/")
        .replace("⁄", "/")
        .replace("π", "pi")
        .replace("²", "**2")
        .replace("³", "**3")
    )
    text = re.sub(r"^\$+", "", text)
    text = re.sub(r"[%°]+$", "", text)
    text = UNIT_RE.sub("", text)
    text = text.replace("\\pm", "±")
    text = text.replace("\\infty", "∞")
    text = text.replace("\\pi", "pi")
    return text.lower().strip()


def label_key(text: str) -> str:
    return re.sub(r"\s+", " ", text.strip().lower())


def is_label(text: str) -> bool:
    key = label_key(text)
    if not key or key in MATH_WORDS or len(key) == 1:
        return False
    if not LABEL_RE.fullmatch(key):
        return False
    if key in LABELS or " " in key or "-" in key or len(key) >= 4:
        return True
    return False


def infinity_value(text: str):
    key = re.sub(r"\s+", "", text.strip())
    table = {
        "∞": oo,
        "+∞": oo,
        "infinity": oo,
        "+infinity": oo,
        "oo": oo,
        "+oo": oo,
        "-∞": -oo,
        "-infinity": -oo,
        "-oo": -oo,
    }
    return table.get(key)


def split_top_commas(text: str) -> list[str]:
    parts: list[str] = []
    depth = 0
    start = 0
    for index, char in enumerate(text):
        if char == "(":
            depth += 1
        elif char == ")":
            depth = max(0, depth - 1)
        elif char == "," and depth == 0:
            parts.append(text[start:index])
            start = index + 1
    parts.append(text[start:])
    return parts


def pair_parts(text: str) -> tuple[str, str] | None:
    trimmed = text.strip()
    if "," not in trimmed:
        return None
    compact = re.sub(r"\s+", "", trimmed)
    body: str | None = None
    if compact.startswith("(") and compact.endswith(")"):
        body = trimmed.strip()[1:-1]
    elif compact.startswith("⟨") and compact.endswith("⟩"):
        body = trimmed.strip()[1:-1]
    elif compact.startswith("<") and compact.endswith(">") and not compact.startswith("<="):
        body = trimmed.strip()[1:-1]
    else:
        if THOUSANDS_RE.fullmatch(compact):
            return None
        if re.search(r"[+*/^=<>]|\\", compact):
            return None
        parts = split_top_commas(trimmed)
        if len(parts) != 2 or not parts[0].strip() or not parts[1].strip():
            return None
        return parts[0].strip(), parts[1].strip()
    parts = split_top_commas(body)
    if len(parts) != 2 or not parts[0].strip() or not parts[1].strip():
        return None
    return parts[0].strip(), parts[1].strip()


def find_inequality(text: str) -> tuple[str, str, str] | None:
    depth = 0
    index = 0
    while index < len(text):
        char = text[index]
        if char == "(":
            depth += 1
        elif char == ")":
            depth = max(0, depth - 1)
        elif depth == 0:
            for op in INEQ_OPS:
                if text.startswith(op, index):
                    left = text[:index].strip()
                    right = text[index + len(op) :].strip()
                    if left and right:
                        return left, op, right
                    return None
        index += 1
    return None


def normalized_inequality(text: str) -> tuple[str, str, str] | None:
    found = find_inequality(text)
    if not found:
        return None
    left, op, right = found
    left_var = bool(re.fullmatch(r"[a-z]", left))
    right_var = bool(re.fullmatch(r"[a-z]", right))
    if left_var:
        return left, op, right
    if right_var:
        return right, FLIP[op], left
    return None


def split_equation(text: str) -> tuple[str, str] | None:
    if find_inequality(text) is not None:
        return None
    if text.count("=") != 1:
        return None
    left, right = text.split("=", 1)
    left = left.strip()
    right = right.strip()
    if not left or not right:
        return None
    return left, right


def prepare_expr(text: str) -> str | None:
    prepared = replace_latex(text)
    prepared = replace_radicals(prepared)
    prepared = re.sub(r"\|([^|]+)\|", r"abs(\1)", prepared)
    if pair_parts(prepared) is None:
        prepared = prepared.replace(",", "")
    prepared = replace_mixed(prepared)
    prepared = implicit_mul(prepared).strip()
    if not prepared or re.search(r"[<>=]", prepared):
        return None
    return prepared


def parse_math(text: str):
    prepared = prepare_expr(text)
    if prepared is None:
        return None
    try:
        return parse_expr(
            prepared,
            local_dict=dict(LOCAL),
            global_dict=GLOBAL,
            transformations=TRANSFORMS,
            evaluate=True,
        )
    except Exception:
        return None


def nearly(left: float, right: float) -> bool:
    diff = abs(left - right)
    if diff <= 1e-6:
        return True
    return diff <= 1e-6 * max(abs(left), abs(right))


def close_complex(left: complex, right: complex) -> bool:
    return nearly(left.real, right.real) and nearly(left.imag, right.imag)


def eval_number(expr, env: dict) -> complex | None:
    try:
        value = expr.subs(env)
        if getattr(value, "free_symbols", None):
            return None
        number = complex(value.evalf())
    except Exception:
        return None
    if not math.isfinite(number.real) or not math.isfinite(number.imag):
        return None
    return number


def expressions_equivalent(left, right) -> bool:
    diff = None
    try:
        diff = sympy.simplify(left - right)
    except Exception:
        diff = None
    if diff is not None and diff == 0:
        return True
    if diff is not None and not diff.free_symbols:
        number = eval_number(diff, {})
        if number is not None:
            return close_complex(number, 0j)
    return samples_equivalent(left, right)


def samples_equivalent(left, right) -> bool:
    names = sorted((left.free_symbols | right.free_symbols), key=lambda item: item.name)
    if not names:
        left_value = eval_number(left, {})
        right_value = eval_number(right, {})
        if left_value is None or right_value is None:
            return False
        return close_complex(left_value, right_value)
    hits = 0
    for start in range(len(SAMPLES)):
        env = {}
        for offset, name in enumerate(names):
            base = SAMPLES[(start + offset) % len(SAMPLES)]
            env[name] = base if offset == 0 else base + 0.53 * offset
        left_value = eval_number(left, env)
        right_value = eval_number(right, env)
        if left_value is None or right_value is None:
            continue
        if not close_complex(left_value, right_value):
            return False
        hits += 1
    return hits >= 3


def constant_multiple(left, right) -> bool:
    if expressions_equivalent(left, sympy.Integer(0)) and expressions_equivalent(right, sympy.Integer(0)):
        return True
    if expressions_equivalent(left, sympy.Integer(0)) or expressions_equivalent(right, sympy.Integer(0)):
        return False
    try:
        ratio = sympy.simplify(sympy.cancel(sympy.together(left) / sympy.together(right)))
    except Exception:
        return False
    if ratio.free_symbols or ratio == 0:
        return False
    number = eval_number(ratio, {})
    if number is None or close_complex(number, 0j):
        return False
    return True


def parse_matrix(text: str):
    match = MATRIX_RE.search(text)
    if not match:
        return None
    if re.sub(r"\s+", "", text) != re.sub(r"\s+", "", match.group(0)):
        return "bad"
    rows = []
    for raw_row in re.split(r"\\\\", match.group(2)):
        if not raw_row.strip():
            continue
        cells = []
        for cell in raw_row.split("&"):
            parsed = parse_math(cell)
            if parsed is None:
                return "bad"
            cells.append(parsed)
        rows.append(cells)
    if not rows:
        return "bad"
    width = len(rows[0])
    if width == 0 or any(len(row) != width for row in rows):
        return "bad"
    return sympy.Matrix(rows)


def matrices_equivalent(left, right) -> bool:
    if left.shape != right.shape:
        return False
    try:
        diff = sympy.simplify(left - right)
    except Exception:
        return False
    return diff == sympy.zeros(*left.shape)


def compare_expressions(left: str, right: str) -> str:
    left_expr = parse_math(left)
    right_expr = parse_math(right)
    if left_expr is None or right_expr is None:
        return "unparsed"
    return "equivalent" if expressions_equivalent(left_expr, right_expr) else "mismatch"


def compare_equations(left: str, right: str) -> str:
    left_eq = split_equation(left)
    right_eq = split_equation(right)
    if left_eq and right_eq:
        left_diff = parse_math(f"({left_eq[0]})-({left_eq[1]})")
        right_diff = parse_math(f"({right_eq[0]})-({right_eq[1]})")
        if left_diff is None or right_diff is None:
            return "unparsed"
        return "equivalent" if constant_multiple(left_diff, right_diff) else "mismatch"
    if left_eq or right_eq:
        peeled_left = PEEL_RE.sub("", left, count=1) if left_eq else left
        peeled_right = PEEL_RE.sub("", right, count=1) if right_eq else right
        if "=" in peeled_left or "=" in peeled_right:
            return "mismatch"
        return compare_expressions(peeled_left, peeled_right)
    return compare_expressions(left, right)


def classify(left_raw: str, right_raw: str) -> tuple[str, str]:
    """Return (relation, kind). relation is equivalent, mismatch, or unparsed."""
    left = clean_surface(left_raw)
    right = clean_surface(right_raw)
    if not left or not right:
        return "unparsed", "symbolic"

    if "±" in left or "±" in right:
        same = re.sub(r"\s+", "", left) == re.sub(r"\s+", "", right)
        return ("equivalent" if same else "mismatch"), "symbolic"

    left_inf = infinity_value(left)
    right_inf = infinity_value(right)
    if left_inf is not None or right_inf is not None:
        if left_inf is None or right_inf is None:
            return "mismatch", "symbolic"
        return ("equivalent" if left_inf == right_inf else "mismatch"), "symbolic"

    left_matrix = parse_matrix(left) if "\\begin{" in left else None
    right_matrix = parse_matrix(right) if "\\begin{" in right else None
    if left_matrix is not None or right_matrix is not None:
        if left_matrix == "bad" or right_matrix == "bad" or left_matrix is None or right_matrix is None:
            if left_matrix == "bad" or right_matrix == "bad":
                return "unparsed", "matrix"
            return "mismatch", "matrix"
        return ("equivalent" if matrices_equivalent(left_matrix, right_matrix) else "mismatch"), "matrix"

    left_pair = pair_parts(left)
    right_pair = pair_parts(right)
    if left_pair or right_pair:
        if not left_pair or not right_pair:
            return "mismatch", "symbolic"
        left_x = parse_math(left_pair[0])
        left_y = parse_math(left_pair[1])
        right_x = parse_math(right_pair[0])
        right_y = parse_math(right_pair[1])
        if None in (left_x, left_y, right_x, right_y):
            return "unparsed", "symbolic"
        same = expressions_equivalent(left_x, right_x) and expressions_equivalent(left_y, right_y)
        return ("equivalent" if same else "mismatch"), "symbolic"

    left_ineq = normalized_inequality(left)
    right_ineq = normalized_inequality(right)
    if left_ineq or right_ineq or find_inequality(left) or find_inequality(right):
        if not left_ineq or not right_ineq:
            if (find_inequality(left) and not left_ineq) or (find_inequality(right) and not right_ineq):
                return "unparsed", "symbolic"
            return "mismatch", "symbolic"
        if left_ineq[0] != right_ineq[0] or left_ineq[1] != right_ineq[1]:
            return "mismatch", "symbolic"
        return compare_expressions(left_ineq[2], right_ineq[2]), "symbolic"

    if is_label(left) or is_label(right):
        if is_label(left) and is_label(right):
            same = label_key(left) == label_key(right)
            return ("equivalent" if same else "mismatch"), "non_symbolic"
        return "mismatch", "symbolic"

    return compare_equations(left, right), "symbolic"


def role_reasons(role: str, relation: str, unconstrained: bool) -> list[str]:
    """SymPy must agree with unconstrained checkMathAnswer.

    A format alias such as `x^7` for the exponent 7 is intentionally not equal,
    and a collapsed place sum is intentionally equal. Both already match the
    unconstrained flag, so only a disagreement is a failure. `role` selects the
    diagnostic label.
    """
    if relation == "unparsed":
        return []
    if (relation == "equivalent") != unconstrained:
        return [f"parity:{role}"]
    return []


def check_item(stats: dict, groups: Counter, row: dict, role: str, value: str, unconstrained: bool) -> None:
    relation, kind = classify(value, row["answer"])
    if relation == "unparsed":
        stats["unparsed"] += 1
        detail = (
            f"UNPARSED {row.get('id')} node={row.get('nodeId')} role={role} "
            f"value={value!r} answer={row.get('answer')!r}"
        )
        print(detail, file=sys.stderr)
        groups[f"unparsed {row.get('nodeId')} {role}"] += 1
        return
    if kind == "matrix":
        stats["matrix_checks"] += 1
    elif kind == "non_symbolic":
        pass
    else:
        stats["symbolic_checks"] += 1
    reasons = role_reasons(role, relation, bool(unconstrained))
    if not reasons:
        return
    stats["failures"] += len(reasons)
    detail = (
        f"FAIL {row.get('id')} node={row.get('nodeId')} seed={row.get('seed')} "
        f"d={row.get('difficulty')} pattern={row.get('patternId')} role={role} "
        f"value={value!r} answer={row.get('answer')!r} unconstrained={unconstrained} "
        f"sympy={relation} reasons={','.join(reasons)}"
    )
    print(detail, file=sys.stderr)
    groups[f"{row.get('nodeId')} {role} {','.join(reasons)}"] += 1


def verify_payload(payload: dict, strict_non_symbolic: bool) -> int:
    rows = payload.get("rows", [])
    stats = {
        "rows": len(rows),
        "symbolic_checks": 0,
        "matrix_checks": 0,
        "non_symbolic_rows": 0,
        "failures": 0,
        "unparsed": 0,
    }
    groups: Counter = Counter()
    for row in rows:
        answer = str(row.get("answer", ""))
        if is_label(clean_surface(answer)):
            stats["non_symbolic_rows"] += 1
            if strict_non_symbolic:
                print(
                    f"non_symbolic id={row.get('id')} node={row.get('nodeId')} answer={answer!r}",
                    file=sys.stderr,
                )
        for item in row.get("acceptableAnswers", []):
            check_item(stats, groups, row, "acceptable", str(item.get("value", "")), bool(item.get("unconstrained")))
        for item in row.get("distractors", []):
            check_item(stats, groups, row, "distractor", str(item.get("value", "")), bool(item.get("unconstrained")))
        for slip in row.get("slips", []):
            check_item(stats, groups, row, f"slip:{slip.get('id')}", str(slip.get("answer", "")), bool(slip.get("unconstrained")))
    if groups:
        print("groups:", file=sys.stderr)
        for key, count in groups.most_common():
            print(f"  {count} {key}", file=sys.stderr)
    print(f"rows: {stats['rows']}")
    print(f"symbolic_checks: {stats['symbolic_checks']}")
    print(f"matrix_checks: {stats['matrix_checks']}")
    print(f"non_symbolic_rows: {stats['non_symbolic_rows']}")
    print(f"failures: {stats['failures']}")
    print(f"unparsed: {stats['unparsed']}")
    if stats["failures"] == 0 and stats["unparsed"] == 0:
        return 0
    return 1


SELF_TEST = [
    ("1/2", "0.5", "equivalent", "symbolic"),
    ("1 1/2", "3/2", "equivalent", "symbolic"),
    ("-1 1/2", "-3/2", "equivalent", "symbolic"),
    ("3sqrt(2)", "sqrt(18)", "equivalent", "symbolic"),
    ("3√2", "sqrt(18)", "equivalent", "symbolic"),
    ("9pi", "9*pi", "equivalent", "symbolic"),
    ("(2,3)", "(3,2)", "mismatch", "symbolic"),
    ("⟨2,3⟩", "(2,3)", "equivalent", "symbolic"),
    ("<2, 3>", "(2,3)", "equivalent", "symbolic"),
    ("x>4", "4<x", "equivalent", "symbolic"),
    ("x >= -4", "-4 <= x", "equivalent", "symbolic"),
    ("x < 4", "x > 4", "mismatch", "symbolic"),
    ("x=5", "5", "equivalent", "symbolic"),
    ("y=2x+1", "2x+1", "equivalent", "symbolic"),
    ("2(x+3)", "2*x+6", "equivalent", "symbolic"),
    ("(x+2)(x+3)", "x^2 + 5x + 6", "equivalent", "symbolic"),
    ("i**2", "-1", "equivalent", "symbolic"),
    ("(2+3i)(1+4i)", "-10+11i", "equivalent", "symbolic"),
    ("log(100)", "2", "equivalent", "symbolic"),
    ("ln(e)", "1", "equivalent", "symbolic"),
    ("4,706", "4706", "equivalent", "symbolic"),
    ("4,706", "(4, 706)", "mismatch", "symbolic"),
    ("3 ± 2", "3±2", "equivalent", "symbolic"),
    ("3 ± 2", "5", "mismatch", "symbolic"),
    ("3 ± 2", "1", "mismatch", "symbolic"),
    ("∞", "∞", "equivalent", "symbolic"),
    ("∞", "1000000", "mismatch", "symbolic"),
    ("-∞", "-∞", "equivalent", "symbolic"),
    ("$40", "40", "equivalent", "symbolic"),
    ("25%", "25", "equivalent", "symbolic"),
    ("18 mph", "18", "equivalent", "symbolic"),
    ("5pi/6", "(5*pi)/6", "equivalent", "symbolic"),
    ("2pi/2", "pi", "equivalent", "symbolic"),
    ("sqrt(8)/4", "sqrt(2)/2", "equivalent", "symbolic"),
    ("5000 + 80 + 2", "5082", "equivalent", "symbolic"),
    ("x^8", "8", "mismatch", "symbolic"),
    ("2xh + h^2", "2x + h", "mismatch", "symbolic"),
    ("2xh + h^2", "h(2x + h)", "equivalent", "symbolic"),
    ("x^2 + 2xh + h^2", "(x+h)^2", "equivalent", "symbolic"),
    ("n = 8", "8", "equivalent", "symbolic"),
    (r"\begin{pmatrix}1&0\\0&1\end{pmatrix}", r"\begin{pmatrix}1&0\\0&1\end{pmatrix}", "equivalent", "matrix"),
    (r"\begin{pmatrix}1&0\\0&1\end{pmatrix}", r"\begin{pmatrix}0&1\\1&0\end{pmatrix}", "mismatch", "matrix"),
    ("parallel", "Parallel", "equivalent", "non_symbolic"),
    ("parallel", "perpendicular", "mismatch", "non_symbolic"),
]


def run_self_test(strict_non_symbolic: bool) -> int:
    failures = 0
    for left, right, relation, kind in SELF_TEST:
        got_relation, got_kind = classify(left, right)
        if got_relation != relation or got_kind != kind:
            failures += 1
            print(
                f"SELF-TEST {left!r} vs {right!r}: expected {relation}/{kind} "
                f"got {got_relation}/{got_kind}",
                file=sys.stderr,
            )
        elif strict_non_symbolic and kind == "non_symbolic":
            print(f"non_symbolic {left!r} vs {right!r} -> {got_relation}")
    if failures:
        print(f"self-test failed: {failures}")
        return 1
    print("self-test ok")
    return 0


def main(argv: list[str]) -> int:
    if any(arg not in {"--self-test", "--strict-non-symbolic"} for arg in argv):
        print("Unknown argument. Expected --self-test and/or --strict-non-symbolic.", file=sys.stderr)
        return 2
    strict = "--strict-non-symbolic" in argv
    if "--self-test" in argv:
        return run_self_test(strict)
    payload = json.load(sys.stdin)
    return verify_payload(payload, strict)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
