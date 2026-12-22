from .extract_qu import run as prepare
from .test import run as test
from ..config import DATA_PATH


def main():

    data_path = DATA_PATH

    # مرحله اول: استخراج و آماده‌سازی سوالات
    questions = prepare(data_path, count=500)

    print(f"Prepared {len(questions)} questions.")

    # مرحله دوم: اجرای تست و ذخیره نتایج
    results = test(questions, "test_results.json")

    print("\n========== TEST RESULTS ==========")
    print(f"Total: {results['total_questions']}")
    print(f"Correct: {results['correct']}")
    print(f"Wrong: {results['wrong']}")
    print(f"Accuracy: {results['accuracy']:.2f}%")


if __name__ == "__main__":
    main()
