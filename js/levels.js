/* Curriculum data. On-screen words live in lang/*.js. The text to type stays English. */
window.YAM = {
  pass: 70,
  star2: 85,
  star3: 96,
  worlds: [
    {
      id: 1,
      title: "Home Row",
      difficulty: "Easy",
      blurb: "Where your fingers rest.",
      levels: [1, 2, 3, 4, 5, 6],
    },
    {
      id: 2,
      title: "Every Letter",
      difficulty: "Medium",
      blurb: "Reach up, then down.",
      levels: [7, 8, 9, 10, 11, 12, 13],
    },
    {
      id: 3,
      title: "Real Writing",
      difficulty: "Tricky",
      blurb: "Sentences, capitals, and marks.",
      levels: [14, 15, 16],
    },
    {
      id: 4,
      title: "Super Typer",
      difficulty: "Hard",
      blurb: "Numbers and a full story.",
      levels: [17, 18],
    },
  ],
  levels: [
    {
      id: 1,
      title: "The bump keys",
      style: "tiles",
      intro:
        "Put your left index finger on F and your right index finger on J. Feel the little bumps. The key is labeled F, and it types a small f. A gap means press the long Space bar with your thumb.",
      coach: "Index fingers rest on the bumps.",
      keys: [
        { code: "KeyF", label: "F", finger: "li" },
        { code: "KeyJ", label: "J", finger: "ri" },
      ],
      text: "fff jjj fjf jfj fj fj ff jj fjfj jfjf fjj jff fj fjfj",
    },
    {
      id: 2,
      title: "D and K",
      style: "tiles",
      intro:
        "D is just left of F. Press it with your left middle finger. K is just right of J. Press it with your right middle finger.",
      coach: "Middle fingers take D and K.",
      keys: [
        { code: "KeyD", label: "D", finger: "lm" },
        { code: "KeyK", label: "K", finger: "rm" },
      ],
      text: "ddd kkk dkd kdk fd jk df kj ddk kkj fdjk dkfd",
    },
    {
      id: 3,
      title: "S and L",
      style: "tiles",
      intro:
        "S is your left ring finger, one key left of D. L is your right ring finger, one key right of K.",
      coach: "Ring fingers take S and L.",
      keys: [
        { code: "KeyS", label: "S", finger: "lr" },
        { code: "KeyL", label: "L", finger: "rr" },
      ],
      text: "sss lll sls lsl fs jl ds kl sfs ljl slsl lss",
    },
    {
      id: 4,
      title: "A and semicolon",
      style: "tiles",
      intro:
        "A is your left pinky, at the end of the home row. The semicolon key is your right pinky, just right of L. It looks like this: ;",
      coach: "Pinkies take A and semicolon.",
      keys: [
        { code: "KeyA", label: "A", finger: "lp" },
        { code: "Semicolon", label: ";", finger: "rp" },
      ],
      text: "aaa ;;; a;a ;a; as; a fad; ask a lass; ala",
    },
    {
      id: 5,
      title: "Home row words",
      style: "prose",
      intro:
        "These are real words made only from the home row. Let your fingers find the keys. The semicolon still uses your right pinky.",
      coach: "Home row words. Same fingers as before.",
      keys: [
        { code: "KeyA", label: "A", finger: "lp" },
        { code: "KeyS", label: "S", finger: "lr" },
        { code: "KeyD", label: "D", finger: "lm" },
        { code: "KeyF", label: "F", finger: "li" },
        { code: "KeyJ", label: "J", finger: "ri" },
        { code: "KeyK", label: "K", finger: "rm" },
        { code: "KeyL", label: "L", finger: "rr" },
        { code: "Semicolon", label: ";", finger: "rp" },
      ],
      text: "dad asks a lad; a sad salad; all fall; a flask",
    },
    {
      id: 6,
      title: "G and H",
      style: "prose",
      intro:
        "G sits just right of F. H sits just left of J. Both index fingers reach in toward the middle.",
      coach: "Index fingers reach in for G and H.",
      keys: [
        { code: "KeyG", label: "G", finger: "li" },
        { code: "KeyH", label: "H", finger: "ri" },
      ],
      text: "ggg hhh a glad flag; half a glass",
    },
    {
      id: 7,
      title: "E and I",
      style: "prose",
      intro:
        "E is above D. Reach up with your left middle finger. I is above K. Reach up with your right middle finger.",
      coach: "Middle fingers reach up for E and I.",
      keys: [
        { code: "KeyE", label: "E", finger: "lm" },
        { code: "KeyI", label: "I", finger: "rm" },
      ],
      text: "eee iii see a kid hide; she likes a file",
    },
    {
      id: 8,
      title: "R and U",
      style: "prose",
      intro:
        "R is above F. Reach up with your left index finger. U is above J. Reach up with your right index finger.",
      coach: "Index fingers reach up for R and U.",
      keys: [
        { code: "KeyR", label: "R", finger: "li" },
        { code: "KeyU", label: "U", finger: "ri" },
      ],
      text: "rrr uuu a red rug; she is sure; a full rule",
    },
    {
      id: 9,
      title: "T and Y",
      style: "prose",
      intro:
        "T is next to R, still your left index finger. Y is next to U, still your right index finger.",
      coach: "Index fingers reach up for T and Y.",
      keys: [
        { code: "KeyT", label: "T", finger: "li" },
        { code: "KeyY", label: "Y", finger: "ri" },
      ],
      text: "ttt yyy the yard; they stay; yes try yet",
    },
    {
      id: 10,
      title: "Top row",
      style: "prose",
      intro:
        "W is above S (left ring). O is above L (right ring). Q is above A (left pinky). P is above semicolon (right pinky).",
      coach: "Top row uses the same fingers as the keys below.",
      keys: [
        { code: "KeyW", label: "W", finger: "lr" },
        { code: "KeyO", label: "O", finger: "rr" },
        { code: "KeyQ", label: "Q", finger: "lp" },
        { code: "KeyP", label: "P", finger: "rp" },
      ],
      text: "how slow; a good owl; pop a quote; we saw water",
    },
    {
      id: 11,
      title: "C, V, and B",
      style: "prose",
      intro:
        "Drop your left hand to the bottom row. C is the middle finger. V and B are the index finger.",
      coach: "Left hand reaches down for C, V, and B.",
      keys: [
        { code: "KeyC", label: "C", finger: "lm" },
        { code: "KeyV", label: "V", finger: "li" },
        { code: "KeyB", label: "B", finger: "li" },
      ],
      text: "a black cat; give a cub a bat; brave voice",
    },
    {
      id: 12,
      title: "N and M",
      style: "prose",
      intro:
        "N is below H, and M is below J. Your right index finger reaches down for both.",
      coach: "Right index finger reaches down for N and M.",
      keys: [
        { code: "KeyN", label: "N", finger: "ri" },
        { code: "KeyM", label: "M", finger: "ri" },
      ],
      text: "my mom made a moon; a fun name; jump home",
    },
    {
      id: 13,
      title: "X and Z",
      style: "prose",
      intro:
        "X is below S. Use your left ring finger. Z is below A, in the bottom corner. Use your left pinky.",
      coach: "Left hand reaches down for X and Z.",
      keys: [
        { code: "KeyX", label: "X", finger: "lr" },
        { code: "KeyZ", label: "Z", finger: "lp" },
      ],
      text: "a lazy fox; six boxes; zip to the zoo",
    },
    {
      id: 14,
      title: "Little sentences",
      style: "prose",
      intro:
        "A period ends a sentence. It is the key with the dot, just to the right of the comma. Reach down with your right ring finger.",
      coach: "Right ring finger reaches down for the period.",
      keys: [{ code: "Period", label: ".", finger: "rr" }],
      text: "the dog runs. a fox sits. she likes jam. we play today. a kid has a red hat.",
    },
    {
      id: 15,
      title: "Big letters",
      style: "prose",
      intro:
        "Big letters need Shift. If the letter is on the left, hold the right Shift with your right pinky. If the letter is on the right, hold the left Shift with your left pinky. Then press the letter.",
      coach: "Hold Shift with the other pinky, then press the letter.",
      keys: [
        { code: "ShiftLeft", label: "Shift", finger: "lp" },
        { code: "ShiftRight", label: "Shift", finger: "rp" },
      ],
      text: "Sam and Mia like to play. Dad has a red hat. Hello Yam. We did it.",
    },
    {
      id: 16,
      title: "Marks and questions",
      style: "prose",
      intro:
        "An exclamation mark is Shift plus the 1 key. A question mark is Shift plus the slash key, at the far right. The comma sits next to M. The apostrophe is the quote key, two keys right of L.",
      coach: "Symbols are just keys. Go slowly.",
      keys: [
        { code: "Digit1", label: "!", finger: "lp", shift: true },
        { code: "Slash", label: "?", finger: "rp", shift: true },
        { code: "Comma", label: ",", finger: "rm" },
        { code: "Quote", label: "'", finger: "rp" },
      ],
      text: "Wow! Is it a fox? Yes, it is. I can't wait.",
    },
    {
      id: 17,
      title: "Number row",
      style: "prose",
      intro:
        "Numbers sit on the top row. Use the same finger as the letter underneath. 1 is above Q (left pinky). 0 is above P (right pinky).",
      coach: "Numbers use the same finger as the letter below.",
      keys: [
        { code: "Digit1", label: "1", finger: "lp" },
        { code: "Digit2", label: "2", finger: "lr" },
        { code: "Digit3", label: "3", finger: "lm" },
        { code: "Digit4", label: "4", finger: "li" },
        { code: "Digit5", label: "5", finger: "li" },
        { code: "Digit6", label: "6", finger: "ri" },
        { code: "Digit7", label: "7", finger: "ri" },
        { code: "Digit8", label: "8", finger: "rm" },
        { code: "Digit9", label: "9", finger: "rr" },
        { code: "Digit0", label: "0", finger: "rp" },
      ],
      text: "I have 10 fingers. 2 hands hold 8 home keys. 3 plus 4 is 7. 6 and 9 make 15.",
    },
    {
      id: 18,
      title: "Yam's story",
      style: "prose",
      intro:
        "This short story uses the whole keyboard: big letters, numbers, and marks. Take your time. Accuracy still wins the stars.",
      coach: "You know these keys. Trust your fingers.",
      keys: [
        { code: "ShiftLeft", label: "Shift", finger: "lp" },
        { code: "ShiftRight", label: "Shift", finger: "rp" },
        { code: "Digit5", label: "5", finger: "li" },
        { code: "Slash", label: "?", finger: "rp", shift: true },
      ],
      text: "On May 5, Yam woke at 7. He ate 3 berries, put on a red hat, and waved. Was the sun up? Yes! What a day.",
    },
  ],
  /* Mouse track. Ids restart at 1 and do not gate the typing path. */
  mouseWorld: {
    id: "mouse",
    track: "mouse",
    levels: [1, 2, 3, 4, 5, 6, 7],
  },
  mouseLevels: [
    {
      id: 1,
      track: "mouse",
      style: "mouse",
      mode: "click",
      size: "xl",
      spots: [
        { x: 50, y: 48 },
        { x: 22, y: 40 },
        { x: 78, y: 42 },
        { x: 30, y: 72 },
        { x: 72, y: 70 },
        { x: 50, y: 28 },
      ],
    },
    {
      id: 2,
      track: "mouse",
      style: "mouse",
      mode: "click",
      size: "lg",
      spots: [
        { x: 16, y: 30 },
        { x: 84, y: 28 },
        { x: 18, y: 74 },
        { x: 82, y: 72 },
        { x: 50, y: 24 },
        { x: 50, y: 76 },
        { x: 34, y: 48 },
        { x: 68, y: 50 },
      ],
    },
    {
      id: 3,
      track: "mouse",
      style: "mouse",
      mode: "buttons",
      choices: ["yes", "no", "next", "stop"],
      asks: ["yes", "next", "no", "stop", "yes", "no", "next", "stop"],
    },
    {
      id: 4,
      track: "mouse",
      style: "mouse",
      mode: "right",
      size: "xl",
      spots: [
        { x: 50, y: 48 },
        { x: 26, y: 36 },
        { x: 74, y: 38 },
        { x: 32, y: 70 },
        { x: 70, y: 66 },
      ],
    },
    {
      id: 5,
      track: "mouse",
      style: "mouse",
      mode: "double",
      size: "lg",
      spots: [
        { x: 50, y: 48 },
        { x: 24, y: 36 },
        { x: 76, y: 40 },
        { x: 30, y: 72 },
        { x: 68, y: 68 },
      ],
    },
    {
      id: 6,
      track: "mouse",
      style: "mouse",
      mode: "drag",
      spots: [
        { x: 20, y: 58, bx: 78, by: 40 },
        { x: 80, y: 64, bx: 24, by: 36 },
        { x: 26, y: 30, bx: 74, by: 72 },
        { x: 76, y: 28, bx: 24, by: 70 },
      ],
    },
    {
      id: 7,
      track: "mouse",
      style: "mouse",
      mode: "precision",
      choices: ["ok", "yes", "no", "next", "stop"],
      asks: ["ok", "stop", "yes", "next", "no", "ok", "next", "stop"],
    },
  ],
};
