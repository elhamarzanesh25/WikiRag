import ast
import operator

from langchain_core.tools import tool

from ..normalizer import normalize_digits

OPERATORS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.FloorDiv: operator.floordiv,
    ast.Mod: operator.mod,
    ast.Pow: operator.pow,
}
UNARY_OPERATORS = {ast.UAdd: operator.pos, ast.USub: operator.neg}


def safe_eval(node):
    """ارزیابی امن AST (فقط عدد و عملگرهای مجاز)."""
    if isinstance(node, ast.Constant):
        if type(node.value) not in (int, float):
            raise ValueError("فقط اعداد مجاز هستند.")
        return node.value

    if isinstance(node, ast.BinOp) and type(node.op) in OPERATORS:
        left, right = safe_eval(node.left), safe_eval(node.right)
        if isinstance(node.op, ast.Pow) and (abs(right) > 100 or abs(left) > 10**6):
            raise ValueError("توان بیش از حد بزرگ است.")
        result = OPERATORS[type(node.op)](left, right)
        if abs(result) > 10**100:
            raise ValueError("نتیجه بیش از حد بزرگ است.")
        return result

    if isinstance(node, ast.UnaryOp) and type(node.op) in UNARY_OPERATORS:
        return UNARY_OPERATORS[type(node.op)](safe_eval(node.operand))

    raise ValueError("عبارت ریاضی نامعتبر است.")


@tool
def calculator(expression: str) -> dict:
    """Evaluate a math expression, for example "(20 * 5) / 2"."""
    try:
        expression = normalize_digits(expression)
        result = safe_eval(ast.parse(expression, mode="eval").body)
        return {"status": "success", "result": result}
    except Exception as e:
        return {"status": "error", "error": str(e)}
