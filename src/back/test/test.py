import json
from ..main import main
from ..normalizer import normalize_for_compare


def run(test_questions, output_path="test_results.json"):

    results = []

    for i, item in enumerate(test_questions, 1):

        question = item["question"]
        expected_answers = item["answers"]

        user_id = f"test_user_{i}"

        response = main(user_id, question)
        generated_answer = response["answer"]

        is_correct = any(
            normalize_for_compare(answer) in normalize_for_compare(generated_answer)
            for answer in expected_answers
        )
        results.append({
            "question": question,
            "title": item["title"],
            "document_id": item["document_id"],
            "generated_answer": generated_answer,
            "expected_answers": expected_answers,
            "correct": is_correct,
            "tool_results": response["tool_results"]
        })

        # ذخیره نتایج بعد از هر سؤال
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(results, f, ensure_ascii=False, indent=4)

    correct_count = sum(r["correct"] for r in results)
    total_count = len(results)

    summary = {
        "total_questions": total_count,
        "correct": correct_count,
        "wrong": total_count - correct_count,
        "accuracy": (correct_count / total_count * 100) if total_count else 0
    }

    return summary
