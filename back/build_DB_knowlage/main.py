# اجرا:  python -m back.build_DB_knowlage.main
from . import build_childs, build_parents


def main():
    print("Step 1/2: building parents...")
    build_parents.run()
    print("Step 2/2: building childs...")
    build_childs.run()
    print("All done.")


if __name__ == "__main__":
    main()
