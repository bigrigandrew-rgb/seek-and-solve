// ─── LEVEL 6: THE SILVER CUP (Genesis 43:16–45:15) ────────────────────────────
//
//  h_gate ——— h_dining ——— h_kitchen
//    |            |
//  h_city_road  h_steward
//    |
//  h_city_gate
//    |
//  h_road
//
//  Play as Benjamin, then Judah, then Joseph.
//  Skills: SEAT logic puzzle (11 seats), multiplication, decoding a cipher, long SAY phrases.

(() => {
  const BROTHERS = ["reuben", "simeon", "levi", "judah", "dan", "naphtali", "gad", "asher", "issachar", "zebulun", "benjamin"];
  const cap = (s) => s[0].toUpperCase() + s.slice(1);

  const seats = (s) => s.flags.seats || (s.flags.seats = {});
  const seatedCount = (s) => Object.keys(seats(s)).length;
  const correctCount = (s) => BROTHERS.filter((b, i) => seats(s)[i + 1] === b).length;

  function cmdSeat(arg, state) {
    const f = state.flags;
    if (state.room !== "h_dining" || !f.joseph_arrived) { print("There is no table to seat anyone at here.", "error"); return; }
    if (f.seating_done) { print("Everyone is already seated. The feast has begun!", "error"); return; }
    const m = (arg || "").match(/^([a-z]+)\s+(?:in\s+)?(?:seat\s+)?(\S+)$/);
    if (!m) { print("Seat whom where? Example: seat reuben 1", "error"); return; }
    const name = m[1], n = toNum(m[2]);
    if (!BROTHERS.includes(name)) { print(`"${name}" is not one of the eleven brothers here. Read the tablet for their names.`, "error"); return; }
    if (n === null || n < 1 || n > 11) { print("The seats are numbered 1 to 11.", "error"); return; }
    const s = seats(state);
    for (const k of Object.keys(s)) if (s[k] === name) delete s[k];
    const bumped = s[n];
    s[n] = name;
    print(`${cap(name)} sits down in seat ${n}.${bumped && bumped !== name ? " " + cap(bumped) + " has to stand up." : ""}`, "response");
    if (seatedCount(state) === 11) {
      const c = correctCount(state);
      if (c === 11) {
        f.seating_done = true;
        addNeed("sad", -15);
        printLines([
          "",
          "The servant checks his master's order and beams. \"All eleven! Exactly right!\"",
          "\"The men were seated before him, the firstborn according to his birthright",
          "and the youngest according to his youth. And the men looked at one another",
          "in amazement.\" (Genesis 43:33)",
          "How could an Egyptian know the order you were born in?",
          "",
          "The servant brings the food. \"Every brother gets 3 loaves of bread. But my master",
          "says the youngest's portion must be FIVE times as much as anyone else's.\"",
          "Servant: \"How many loaves do I give Benjamin?\""
        ], "narration");
      } else {
        print(`The servant checks his master's order. "${c} of the 11 brothers are in the right seat."`, "narration");
        print("Use SEAT again to move brothers around. Inspect table to see the seats.", "system");
      }
    }
  }

  function tableView(state) {
    const s = seats(state);
    const lines = ["THE FEAST TABLE"];
    for (let i = 1; i <= 11; i++) lines.push(`  Seat ${String(i).padStart(2)}: ${s[i] ? cap(s[i]) : "(empty)"}`);
    return lines;
  }

  function sayInDining(text, state) {
    const f = state.flags;
    const n = findNumber(text);
    if (!f.seating_done) { print("The servant: \"First, help me seat everyone. Read the tablet!\"", "narration"); return; }
    if (!f.portion_benjamin) {
      if (n === 15) {
        f.portion_benjamin = true;
        print("Servant: \"Fifteen loaves for Benjamin! Five times three. And how many loaves in all for the eleven of you?\"", "narration");
      } else print("Servant: \"Hmm. Each brother gets 3 loaves, and Benjamin's is five times as much. How many for Benjamin?\"", "narration");
      return;
    }
    if (!f.portion_total) {
      if (n === 45) {
        f.portion_total = true;
        f.feast_done = true;
        addNeed("hungry", -60);
        addNeed("thirsty", -40);
        addNeed("sad", -20);
        printLines([
          "Servant: \"Forty-five! Ten brothers with 3 loaves is 30, and 15 for Benjamin.\"",
          "",
          "\"They drank and were merry with him.\" (Genesis 43:34)",
          "For the first time in years, your brothers laugh together.",
          "",
          "That night, as you fall asleep, you hear the governor speaking quietly",
          "to his steward. You cannot hear the words.",
          "",
          "In the morning, the steward calls from his room south of the hall:",
          "\"Come and get your travel pass before you leave the city!\""
        ], "narration");
      } else print("Servant: \"Ten brothers have 3 loaves each, and Benjamin has 15. How many is that all together?\"", "narration");
      return;
    }
    print("The servant smiles. \"Safe travels!\"", "narration");
  }

  function sayAtHouse(text, state) {
    const f = state.flags;
    if (!f.judah_spoke) {
      if (hasAny(text, "take me instead", "me instead", "let me stay", "i will stay", "keep me", "take me",
                 "in his place", "instead of him", "instead of the boy", "instead of benjamin", "let me be your servant", "i will be your servant")) {
        f.judah_spoke = true;
        printLines([
          "Judah steps forward. \"Please, my lord. Our father is old. He has already lost",
          "one son he loved. If the boy does not come home, our father will die of grief.",
          "I promised my father I would be responsible for the boy.",
          "So please, let me stay as your servant instead of him,",
          "and let the boy go home with his brothers.\" (Genesis 44:18-34)",
          "",
          "The governor's face changes. His hands are shaking."
        ], "narration");
        switchPlayer("Joseph", [
          "You are Joseph. Your brothers — the same brothers who sold you — stand in front",
          "of you. Judah, who once sold you, has just offered to become a slave to save",
          "Benjamin. They have changed. You cannot hold back your tears any longer.",
          "But you want to be alone with your brothers. Your Egyptian servants are all around."
        ]);
        return;
      }
      if (hasAny(text, "innocent", "did not steal", "didnt steal", "not take", "didnt take", "not a thief", "someone put")) {
        print("Governor: \"The cup was found in his sack. The one who had it will be my servant.\"", "narration");
        return;
      }
      print("Governor: \"Go home to your father in peace. Only the boy stays.\"", "narration");
      print("What did Judah promise his father about Benjamin?", "system");
      return;
    }
    if (!f.room_cleared) {
      if (hasAny(text, "go out", "everyone out", "leave", "leave us", "get out", "leave the room", "send everyone out", "everyone leave")) {
        f.room_cleared = true;
        print("Joseph: \"Make everyone go out from me!\" (Genesis 45:1) The servants hurry out. Only you and your brothers remain.", "narration");
        return;
      }
      if (hasAll(text, "joseph")) {
        print("Not yet — your Egyptian servants are all around. You want to be alone with your brothers. (Genesis 45:1)", "system");
        return;
      }
      print("Your servants stare at you. You can hardly speak. You want them to leave.", "narration");
      return;
    }
    if (!f.revealed) {
      if (hasAny(text, "i am joseph", "im joseph", "it is me joseph", "its me joseph", "i am your brother joseph", "i am your brother")) {
        f.revealed = true;
        printLines([
          "You weep so loudly that the Egyptians outside hear it.",
          "Joseph: \"I am Joseph! Is my father still alive?\" (Genesis 45:3)",
          "",
          "Your brothers cannot answer. They step back, terrified.",
          "Joseph — the brother they sold — is the governor of Egypt!"
        ], "narration");
        return;
      }
      print("Your brothers wait, confused. Tell them who you really are.", "narration");
      return;
    }
    if (hasAny(text, "not be afraid", "dont be afraid", "do not be distressed", "dont be upset", "do not be upset",
               "come near", "come close", "do not be angry with yourselves", "dont be angry with yourselves", "i forgive you", "forgive you")) {
      levelComplete([
        "Joseph: \"Come near to me. I am your brother Joseph, whom you sold into Egypt.",
        "And now do not be distressed or angry with yourselves, because you sold me here,",
        "for God sent me before you to preserve life.\" (Genesis 45:4-5)",
        "",
        "Joseph throws his arms around Benjamin and weeps. He kisses all his brothers.",
        "\"After that his brothers talked with him.\" (Genesis 45:15)",
        "",
        "Joseph: \"Hurry home to my father. Tell him God has made me lord of all Egypt.",
        "Come down to me — and bring him with you.\""
      ]);
      return;
    }
    print("Your brothers are too frightened to move. Help them not to be afraid.", "narration");
  }

  addLevel({
    number: 6,
    title: "The Silver Cup",
    player: "Benjamin",
    start: "h_gate",
    hideExits: true,
    needsRate: 0.4,
    hintCost: { sad: 8, tired: 5 },
    startNeeds: { thirsty: 35, hungry: 40, tired: 25, sad: 25 },
    intro: [
      "You are Benjamin, the youngest of Jacob's twelve sons.",
      "Your brothers brought you to Egypt so they could buy grain — and free Simeon.",
      "The governor of Egypt has ordered you all to come to his house."
    ],
    newCommands: [
      ["seat [name] [number]", "Seat a brother. Example: seat reuben 1"],
      ["(longer phrases)",     "This level needs whole sentences with SAY"]
    ],

    rooms: {
      h_gate: {
        name: "The Governor's House",
        description: (s) => s.flags.cup_found
          ? `The governor's great hall. The governor stands before you, stern and silent.
Your brothers are on their knees around you.`
          : `The gate of the governor's house — a fine stone house with painted walls.
The dining hall is through the door to the east. The city road is to the south.`,
        exits: { east: "h_dining", south: "h_city_road" },
        people: ["steward", "governor", "simeon"],
        beforeWalk: (dir, state) => {
          if (state.flags.cup_found) {
            print("You cannot leave. Everything depends on what happens here.", "error");
            return true;
          }
          return false;
        },
        events: {
          onEnter: (state) => {
            const f = state.flags;
            if (!f.arrived) {
              f.arrived = true;
              return [
                "Your brothers are afraid. Judah whispers: \"It is because of the silver",
                "that came back in our sacks. He will make us slaves!\" (Genesis 43:18)",
                "The steward smiles. \"Peace to you. Do not be afraid. Your God, the God of",
                "your father, put treasure in your sacks. I had your silver.\" (Genesis 43:23)",
                "Then he brings out Simeon — free! Everyone hugs him.",
                "Steward: \"Wash your feet and go into the dining hall, east of here.",
                "My master will eat with you at noon.\""
              ];
            }
            if (f.cup_found && !f.judah_turn) {
              f.judah_turn = true;
              switchPlayer("Judah", [
                "You are Judah. You promised your father you would be responsible for Benjamin."
              ]);
              return [
                "You all fall on the ground before the governor.",
                "Governor: \"What is this you have done? Did you not know a man like me",
                "can find things out?\" (Genesis 44:15)",
                "Judah: \"What can we say? God has found out our guilt.\"",
                "Governor: \"Only the man who had my cup will be my servant.",
                "The rest of you, go home in peace to your father.\" (Genesis 44:17)",
                "Benjamin is shaking. Everyone looks at you, Judah."
              ];
            }
            return [];
          }
        }
      },

      h_dining: {
        name: "The Dining Hall",
        description: `A long hall with a low table and eleven numbered cushions for the
brothers. A clay tablet with writing hangs by the door. The kitchen is east.
The steward's room is south. The house gate is back to the west.`,
        exits: { west: "h_gate", east: "h_kitchen", south: "h_steward" },
        items: ["tablet"],
        people: ["servant", "governor"],
        scenery: {
          "table": (s) => tableView(s),
          "servant": "A young servant holding a list. He looks worried.",
          "governor": "He sits at his own table, apart from you, as Egyptians do. He keeps looking at you."
        },
        events: {
          onEnter: (state) => {
            const f = state.flags;
            if (!f.joseph_arrived) {
              f.joseph_arrived = true;
              return [
                "At noon the governor arrives. Your brothers bow down and give him the gifts.",
                "Governor: \"Is your father well, the old man you told me about? Is he still alive?\"",
                "He looks at you. \"Is this your youngest brother? God be gracious to you, my son.\"",
                "(Genesis 43:27-29) Then he hurries out of the room, as if he is about to cry.",
                "",
                "A servant rushes up to you. \"Please help me! My master told me to seat you",
                "in a very particular order, but I have forgotten it! He wrote clues on that",
                "tablet. Can you help me seat everyone?\"",
                "(READ the tablet. Use SEAT, for example: seat reuben 1.",
                "Inspect table to see who sits where.)"
              ];
            }
            return [];
          }
        }
      },

      h_kitchen: {
        name: "The Kitchen",
        description: `Cooks rush between hot ovens. The smell of fresh bread is wonderful.
The dining hall is back to the west.`,
        exits: { west: "h_dining" },
        items: ["bread_loaf", "water_jug"],
        itemQty: { bread_loaf: 3, water_jug: 3 }
      },

      h_steward: {
        name: "The Steward's Room",
        description: `A neat room full of records. A chart of Egyptian picture-signs is
painted on the wall. The dining hall is to the north.`,
        exits: { north: "h_dining" },
        people: ["steward"],
        readables: {
          "wall": [
            "PICTURE-SIGNS AND THEIR LETTERS",
            "  owl = A     foot = B     basket = C   cobra = D    hand = E",
            "  bird = G    rope = H     reed = I     lion = L     water = N",
            "  eye = O     snake = P    mouth = R    sun = S      bread = T",
            "A | means a new word."
          ],
          "chart": "Read the wall."
        },
        restable: true,
        restMessage: "You sit on a bench in the steward's room and rest.",
        events: {
          onEnter: (state) => {
            const f = state.flags;
            if (f.feast_done && !f.has_pass) {
              f.has_pass = true;
              addToInventory("travel_pass");
              return [
                "The steward hands each of you a travel pass, written in picture-signs.",
                "Steward: \"The guards at the city gate will ask what your pass says.",
                "Say it to them in your own language, and they will let you through.\"",
                "Steward: \"You may use the chart on my wall. Go in pea— er, safe travels.\""
              ];
            }
            if (!f.feast_done) return ["The steward is busy. \"Come back after the feast.\""];
            return [];
          }
        }
      },

      h_city_road: {
        name: "The City Road",
        description: `A busy road through the city. The governor's house is to the north.
The city gate is to the south.`,
        exits: { north: "h_gate", south: "h_city_gate" },
        beforeWalk: (dir, state) => {
          if (dir === "south" && !state.flags.feast_done) {
            print("You cannot leave yet. The governor has invited you to eat with him.", "error");
            return true;
          }
          return false;
        }
      },

      h_city_gate: {
        name: "The City Gate",
        description: `The great gate of the city, guarded by soldiers with spears.
The road home to Canaan runs south. The city road is back to the north.`,
        exits: { north: "h_city_road", south: "h_road" },
        people: ["guard"],
        scenery: { "guard": "\"Travel pass! What does your pass say?\"" },
        beforeWalk: (dir, state) => {
          if (dir === "south" && !state.flags.gate_open) {
            print("Guard: \"Halt! What does your travel pass say?\" (Use SAY.)", "error");
            return true;
          }
          return false;
        }
      },

      h_road: {
        name: "The Road Home",
        description: `The dusty road out of Egypt, stretching away across the desert toward
Canaan. Your donkeys are loaded with grain. The city gate is back to the north.`,
        exits: { north: "h_city_gate" },
        noExitMsg: "Your brothers will not leave Benjamin. Everyone turns back toward the city, to the north.",
        scenery: {
          "sack": (s) => {
            if (s.flags.cup_found) return "Your sack. The silver cup was in it. You did not put it there!";
            s.flags.cup_found = true;
            s.flags.steward_caught = true;
            addNeed("sad", 25);
            return [
              "You open your sack with trembling hands. There, on top of the grain —",
              "the governor's silver cup!",
              "\"But I didn't take it!\" you cry. Nobody hears you.",
              "Your brothers tear their clothes in grief. (Genesis 44:12-13)",
              "Judah puts a hand on your shoulder. \"We will all go back together.\"",
              "Walk back north to the governor's house."
            ];
          }
        },
        beforeWalk: (dir, state) => {
          if (dir === "north" && !state.flags.cup_found) {
            print("The steward is searching every sack, from the oldest brother to the youngest. He is at yours now.", "error");
            print("(Inspect sack.)", "system");
            return true;
          }
          return false;
        },
        events: {
          onEnter: (state) => {
            if (!state.flags.overtaken) {
              state.flags.overtaken = true;
              return [
                "You have not gone far when the steward gallops up behind you!",
                "Steward: \"Why have you repaid evil for good? Why did you steal",
                "my master's silver cup?\" (Genesis 44:4-5)",
                "Judah: \"We would never do such a thing! If any of us has it,",
                "let him be your servant!\"",
                "The steward searches the sacks, starting with Reuben, the oldest...",
                "Reuben's — nothing. Simeon's — nothing. Levi's... Judah's...",
                "Then he comes to the youngest. Yours."
              ];
            }
            return [];
          }
        }
      }
    },

    items: {
      tablet: {
        name: "clay tablet",
        aliases: ["tablet", "clues"],
        description: "A clay tablet with clues about where each brother sits. You could READ it.",
        takeable: false,
        cantTake: "The servant needs the tablet to stay here.",
        readText: [
          "HOW MY GUESTS ARE TO BE SEATED (seats 1 to 11)",
          "  The brothers: Reuben, Simeon, Levi, Judah, Dan, Naphtali,",
          "                Gad, Asher, Issachar, Zebulun, Benjamin.",
          "  1. Reuben, the firstborn, sits in seat 1.",
          "  2. Benjamin, the youngest, sits in the last seat.",
          "  3. Judah sits in seat 4.",
          "  4. Levi sits right before Judah.",
          "  5. Simeon sits between Reuben and Levi.",
          "  6. Gad sits three seats after Judah.",
          "  7. Asher sits right after Gad.",
          "  8. Zebulun sits right before Benjamin.",
          "  9. Issachar sits right before Zebulun.",
          " 10. Dan and Naphtali sit next to each other. Dan is older, so he sits first."
        ]
      },
      travel_pass: {
        name: "travel pass",
        aliases: ["pass"],
        description: "A strip of papyrus covered in Egyptian picture-signs. You could READ it.",
        takeable: true,
        weight: 0,
        readText: [
          "The travel pass says, in picture-signs:",
          "   bird  eye   |   reed  water   |   snake  hand  owl  basket  hand",
          "(The chart in the steward's room shows what each sign means.)"
        ]
      }
    },

    command: (verb, arg, input, state) => {
      if (verb === "seat") { cmdSeat(arg, state); return true; }
      if (verb === "say" && arg) {
        if (state.room === "h_dining") {
          print(`You say, "${arg}."`, "response");
          sayInDining(arg, state);
          return true;
        }
        if (state.room === "h_city_gate" && !state.flags.gate_open) {
          print(`You say, "${arg}."`, "response");
          if (!has("travel_pass")) { print("Guard: \"Where is your pass?\"", "narration"); return true; }
          if (hasAll(arg, "go in peace")) {
            state.flags.gate_open = true;
            print("Guard: \"'Go in peace.' Correct. Off you go!\" The guards step aside. The road home is south.", "narration");
          } else {
            print("The guard frowns. \"That is not what it says. Read it again.\"", "narration");
          }
          return true;
        }
        if (state.room === "h_gate" && state.flags.cup_found) {
          print(`You say, "${arg}."`, "response");
          sayAtHouse(arg, state);
          return true;
        }
      }
      return false;
    },

    hint: (state) => {
      const f = state.flags;
      if (!f.joseph_arrived) return { id: "dining", tiers: [
        "The steward told you where to go.",
        "The dining hall is east of the house gate.",
        "Type: walk east"
      ]};
      if (!f.seating_done) {
        const s = seats(state);
        const wrong = BROTHERS.findIndex((b, i) => s[i + 1] !== b);
        const who = BROTHERS[wrong];
        return { id: "seat", tiers: [
          "Read the tablet. Start with the clues that give a seat number.",
          "Reuben is 1, Judah is 4 and Benjamin is 11. \"Right before\" means one seat lower; \"right after\" means one higher. Work outward from the numbers you know.",
          `Seat ${wrong + 1} is ${cap(who)}'s. Type: seat ${who} ${wrong + 1}`
        ]};
      }
      if (!f.portion_benjamin) return { id: "p1", tiers: [
        "Each brother gets 3 loaves. Benjamin's is five times as much.",
        "Five times three = ?",
        "5 × 3 = 15. Type: say 15"
      ]};
      if (!f.portion_total) return { id: "p2", tiers: [
        "Ten brothers get 3 loaves each. Benjamin gets 15.",
        "10 × 3 = 30. Then add Benjamin's loaves.",
        "30 + 15 = 45. Type: say 45"
      ]};
      if (!f.has_pass) return { id: "pass", tiers: [
        "The steward called for you.",
        "The steward's room is south of the dining hall.",
        "From the dining hall, walk south."
      ]};
      if (!f.gate_open) return { id: "decode", tiers: [
        "Read your travel pass. Then read the chart on the steward's wall.",
        "Each picture-sign is one letter. bird = G, eye = O. Keep going!",
        "The pass says GO IN PEACE. At the city gate, type: say go in peace"
      ]};
      if (!f.cup_found) return { id: "road", tiers: [
        "It is time to go home.",
        "The city gate is south of the city road. The road home is beyond it.",
        "Walk south through the gate. If the steward stops you: inspect sack"
      ]};
      if (!f.judah_spoke) return { id: "judah", tiers: [
        "Judah made a promise to his father in the last level. What was it?",
        "Judah promised to be responsible for Benjamin. He offered to stay in Benjamin's place.",
        "Type: say take me instead"
      ]};
      if (!f.room_cleared) return { id: "clear", tiers: [
        "Joseph wanted to be alone with his brothers.",
        "Tell the Egyptian servants to leave.",
        "Type: say everyone go out"
      ]};
      if (!f.revealed) return { id: "reveal", tiers: [
        "It is time for the brothers to learn the truth.",
        "Tell them who you really are.",
        "Type: say i am joseph"
      ]};
      return { id: "comfort", tiers: [
        "Your brothers are terrified of you.",
        "Joseph forgave them. He told them not to be afraid.",
        "Type: say do not be afraid"
      ]};
    }
  });
})();
