import type { MathKeyboardConfig, MathKeyboardKey } from "@/components/CustomMathKeyboard";

const chars = (list: string): MathKeyboardKey[] => list.split(" ").map((c) => ({ label: c, text: c }));

/** Le clavier du site pour écrire du code : lettres, chiffres et symboles des programmes. */
export const CODE_KEYBOARD: MathKeyboardConfig = {
  tabs: [
    { id: "abc", label: "ABC", rows: [], special: "abc" },
    { id: "num", label: "123", rows: [chars("7 8 9 + -"), chars("4 5 6 * /"), chars("1 2 3 < >"), chars("0 . , = %")] },
    {
      id: "code",
      label: "( ) :",
      rows: [
        chars("( ) [ ] { }"),
        chars(": = ! < > _"),
        chars("\" ' # + - *"),
        [...chars("/ % ."), { label: "⇤", cmd: "dedent" }, { label: "⇥", cmd: "indent" }],
      ],
    },
  ],
};
