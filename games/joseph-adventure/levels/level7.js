// ─── LEVEL 7: BRING FATHER HOME (Genesis 45:16–46:30, 50:15–21) ───────────────
//
//                        r_tent ——— r_camp
//                           |
//               r_hills  r_wagons
//                  |        |
//                  |   r_south_road
//                  |        |
//  r_dunes — r_shur_well — r_shur1 — r_beersheba — r_salt
//                  |                    |
//               r_sand1               r_zin
//                  |
//  r_goshen — r_sand2 — r_marsh
//
//  r_epilogue: reached by event, no exits.
//  Skills: follow written directions (exits hidden, no compass words in the
//  wilderness), multi-step water math, typing a verse exactly, recall.

(() => {
  const PEOPLE = 70, PER_JUG = 10, PER_DAY = PEOPLE / PER_JUG; // 7 jugs a day
  const WELLS = { r_beersheba: 14, r_shur_well: 21 };         // jugs each stretch needs
  const WILD = new Set(["r_beersheba", "r_zin", "r_salt", "r_shur1", "r_hills", "r_shur_well",
                        "r_dunes", "r_sand1", "r_sand2", "r_marsh", "r_goshen"]);
  const PROMISE = "dont be afraid to go down into egypt for there i will make of you a great nation";
  const NEXT_STEP = {
    r_beersheba: "walk west", r_shur1: "walk west", r_shur_well: "walk south",
    r_sand1: "walk south", r_sand2: "walk west",
    r_zin: "walk north (back to Beersheba)", r_salt: "walk west (back to Beersheba)",
    r_hills: "walk south (back to the road)", r_dunes: "walk east (back to the well)",
    r_marsh: "walk west (back to the road)"
  };
  const QUIZ = [
    { q: "How many pieces of silver did your brothers sell you for?", check: (t) => findNumber(t) === 20,
      a: "20", yes: "Twenty pieces of silver. They thought they would never see you again." },
    { q: "In prison, how many branches were on the vine in the cupbearer's dream?", check: (t) => findNumber(t) === 3,
      a: "3", yes: "Three branches — three days. And it happened just as God said." },
    { q: "How many years of famine did God show Pharaoh?", check: (t) => findNumber(t) === 7,
      a: "7", yes: "Seven years. And because of God's warning, no one starved." },
    { q: "Which brother promised to be responsible for Uncle Benjamin?", check: (t) => hasAll(t, "judah"),
      a: "judah", yes: "Judah! He even offered to be a slave in Benjamin's place." },
    { q: "Where did God speak to Great-grandfather Jacob on the way to Egypt?", check: (t) => hasAny(t, "beersheba", "beer sheba"),
      a: "beersheba", yes: "At Beersheba, at the altar, in a vision in the night." }
  ];

  function dayStep(fromId) {
    return (dir, state) => {
      const dest = GAME.rooms[fromId].exits[dir];
      if (!dest || !WILD.has(dest)) return false;
      const f = state.flags;
      if (fromId === "r_beersheba" && !f.promise_typed) {
        print(f.worshiped ? "Jacob will not leave until he has rested here and heard from God."
                          : "Jacob will not go on yet. He wants to stop and worship God here at Beersheba. (Genesis 46:1)", "error");
        return true;
      }
      if ((f.water || 0) === 0 && WELLS[fromId]) {
        print("The wagons have no water for the journey! LOAD water at this well first.", "error");
        return true;
      }
      if ((f.water || 0) < PER_DAY) {
        const back = f.last_well || "r_beersheba";
        f.water = 0;
        addNeed("tired", 15);
        addNeed("sad", 10);
        addNeed("thirsty", 20);
        printLines([
          "Halfway through the day, the last water jug is empty.",
          "The children are crying with thirst. The caravan cannot go on.",
          `Sadly, you turn the whole family around and go back to ${GAME.rooms[back].name}.`,
          "(You will have to load water and try again. Count the days carefully!)"
        ], "error");
        moveToRoom(back);
        return true;
      }
      f.water -= PER_DAY;
      print(`(One day's journey. The family drinks ${PER_DAY} jugs of water. ${f.water} jug${f.water === 1 ? "" : "s"} left.)`, "system");
      return false;
    };
  }

  function wild(id, def) {
    return Object.assign({ beforeWalk: dayStep(id) }, def);
  }

  function cmdLoadWater(arg, state) {
    const f = state.flags;
    const cap = WELLS[state.room];
    if (!cap) { print("There is no well here to load water from.", "error"); return; }
    if (!/\bwater\b|\bjugs?\b/.test(arg)) { print("Load what? Example: load 5 water", "error"); return; }
    const n = findNumber(arg);
    if (n === null || n < 1) { print("How many jugs? Example: load 5 water", "error"); return; }
    const have = f.water || 0;
    if (have + n > cap) {
      printLines([
        "The wagons groan. The oxen cannot pull that much!",
        "Joseph's letter said to take only the water you need to reach the next well.",
        "How many days is it to the next well? How many jugs does the family drink each day?"
      ], "error");
      return;
    }
    f.water = have + n;
    f.last_well = state.room;
    print(`You fill ${n} jugs at the well and load them onto the wagons. (${f.water} jugs on the wagons.)`, "success");
  }

  function checkPromise(text, state) {
    let t = text.replace(/\bdo not\b/g, "dont");
    t = t.replace(/^i am god the god of your father /, "");
    const want = PROMISE.split(" "), got = t.split(" ");
    if (t === PROMISE) {
      state.flags.promise_typed = true;
      addNeed("sad", -40);
      printLines([
        "Jacob smiles through his tears. \"Yes. That is what God said.",
        "We will never forget it.\"",
        "",
        "In the morning the family sets out again, with new courage.",
        "Follow Joseph's letter. Load water at the well before you leave."
      ], "narration");
      return;
    }
    const i = want.findIndex((w, k) => got[k] !== w);
    const right = i === -1 ? want.length : i;
    print(`Jacob listens carefully. "You got the first ${right} of ${want.length} words right."`, "narration");
    if (i === -1) print("But you added extra words at the end. Try again.", "system");
    else print(`Word ${i + 1} should be "${want[i]}"${got[i] ? ` — you typed "${got[i]}"` : ""}. Try again. (Inspect altar to see the promise.)`, "system");
  }

  function sayInEpilogue(text, state) {
    const f = state.flags;
    if (!f.forgave) {
      if (hasAny(text, "not be afraid", "dont be afraid", "do not fear", "dont fear", "i forgive you", "forgive you", "i will take care of you")) {
        f.forgave = true;
        f.quiz = 0;
        printLines([
          "Joseph: \"Do not be afraid. Am I in the place of God?",
          "You meant evil against me, but God meant it for good,",
          "to bring it about that many people should be kept alive, as they are today.",
          "So do not fear. I will provide for you and your little ones.\" (Genesis 50:19-21)",
          "He comforts his brothers and speaks kindly to them.",
          "",
          "Later, Ephraim's children run in. \"Grandfather Joseph! Tell us the story again!",
          "We will ask YOU questions this time!\"",
          "",
          "Child: \"" + QUIZ[0].q + "\""
        ], "narration");
        return;
      }
      print("Your brothers stay on their knees, trembling. They are afraid of you.", "narration");
      return;
    }
    const q = QUIZ[f.quiz];
    if (!q) return;
    if (q.check(text)) {
      print("Child: \"" + q.yes + "\"", "narration");
      f.quiz++;
      if (f.quiz < QUIZ.length) {
        print("Child: \"" + QUIZ[f.quiz].q + "\"", "narration");
      } else {
        levelComplete([
          "The children clap. \"That is the best story in the world!\"",
          "Joseph looks at his brothers, his children and his grandchildren — all safe,",
          "all together, all kept alive through the famine.",
          "",
          "\"You meant evil against me, but God meant it for good.\" — Genesis 50:20",
          "",
          "Thank you for playing Joseph in Egypt."
        ]);
      }
    } else {
      print("The child giggles. \"No, that's not it! Think back!\"", "narration");
    }
  }

  addLevel({
    number: 7,
    title: "Bring Father Home",
    player: "Judah",
    start: "r_tent",
    hideExits: true,
    needsRate: 0.5,
    hintCost: { sad: 10, tired: 5 },
    startNeeds: { thirsty: 30, hungry: 30, tired: 30, sad: 20 },
    startInventory: ["letter"],
    intro: [
      "You are Judah. You and your brothers have hurried home from Egypt with",
      "wonderful news — and with wagons that Pharaoh sent to carry your family.",
      "Joseph gave you a letter. In the wilderness there are no signs and no roads:",
      "follow the letter exactly. Type READ LETTER."
    ],
    newCommands: [
      ["load [number] water",  "Load water jugs onto the wagons at a well"],
      ["(directions)",         "In the wilderness, only Joseph's letter shows the way"]
    ],

    rooms: {
      r_tent: {
        name: "Jacob's Tent",
        description: `Your father's tent in Canaan. Old Jacob sits on his mat. The family camp
is to the east. Pharaoh's wagons wait to the south.`,
        exits: { east: "r_camp", south: "r_wagons" },
        items: ["bread_loaf", "water_jug"],
        itemQty: { bread_loaf: 2, water_jug: 2 },
        people: ["jacob"],
        restable: true,
        scenery: {
          "jacob": (s) => s.flags.believes ? "Jacob is smiling. \"My son Joseph is alive!\""
                        : "Your father is very old. He has mourned for Joseph for twenty-two years."
        },
        onGive: (itemId, who) => who === "jacob"
          ? { lines: ["Jacob turns it over in his hands. \"This is a fine thing... but it is not my son.\"",
                      "He needs to SEE something that proves Joseph is alive."] }
          : null,
        events: {
          onEnter: (state) => {
            if (!state.flags.arrived_home) {
              state.flags.arrived_home = true;
              return ["Jacob looks up. \"My sons! You are back — and Simeon and Benjamin too! What news?\""];
            }
            return [];
          }
        }
      },

      r_camp: {
        name: "The Family Camp",
        description: `Tents, flocks and children everywhere. This is the whole family of Israel.
The camp master stands with a long list. Jacob's tent is to the west.`,
        exits: { west: "r_tent" },
        people: ["camp master", "master"],
        scenery: {
          "camp master": "He holds a list of every family in the camp.",
          "master": "He holds a list of every family in the camp.",
          "list": "Read it."
        },
        readables: {
          "list": [
            "THE FAMILY OF ISRAEL (Genesis 46:8-27)",
            "  Leah's family ........ 33",
            "  Zilpah's family ...... 16",
            "  Rachel's family ...... 14",
            "  Bilhah's family ......  7"
          ]
        },
        events: {
          onEnter: (state) => {
            const f = state.flags;
            if (!f.believes) return ["Camp master: \"We cannot pack up until your father agrees to go.\""];
            if (!f.counted) {
              return [
                "Camp master: \"Your father says we are going to Egypt! Before we pack,",
                "I must know how many people are going. Read my list.",
                "How many people are in the family of Israel, in all?\""
              ];
            }
            return [];
          }
        }
      },

      r_wagons: {
        name: "Pharaoh's Wagons",
        description: `Egyptian wagons, painted and strong, pulled by oxen. Pharaoh sent them
to carry Jacob's family to Egypt. Donkeys are loaded with food. Jacob's tent is
to the north. The south road leads away to the south.`,
        exits: { north: "r_tent", south: "r_south_road" },
        items: ["bread_loaf", "water_jug"],
        itemQty: { bread_loaf: 4, water_jug: 4 },
        beforeWalk: (dir, state) => {
          if (dir === "south" && !state.flags.camp_ready) {
            print(state.flags.believes
              ? "The family is not ready. The camp master, east of Jacob's tent, needs your help."
              : "You cannot leave without your father!", "error");
            return true;
          }
          return false;
        },
        events: {
          onEnter: (state) => {
            const f = state.flags;
            if (f.jacob_following && !f.believes) {
              f.believes = true;
              addNeed("sad", -30);
              return [
                "Jacob walks slowly around the wagons. He touches the painted wood.",
                "He sees the Egyptian donkeys loaded with good things. His hands shake.",
                "\"When he saw the wagons that Joseph had sent, the spirit of their father",
                "Jacob revived.\" (Genesis 45:27)",
                "Jacob: \"It is enough! Joseph my son is still alive.",
                "I will go and see him before I die.\" (Genesis 45:28)",
                "",
                "Now the family must get ready. The camp master is east of Jacob's tent."
              ];
            }
            return [];
          }
        }
      },

      r_south_road: {
        name: "The South Road",
        description: `A rocky road winding south through the hills of Canaan. The wagons
creak behind you. Pharaoh's wagons are back to the north. Beersheba is south.`,
        exits: { north: "r_wagons", south: "r_beersheba" }
      },

      r_beersheba: wild("r_beersheba", {
        name: "Beersheba, the Well of the Oath",
        description: `Beersheba: an old well, and a stone altar built long ago by Isaac,
Jacob's father. Past here there are no more roads — only wilderness in
every direction. The south road leads back north to Canaan.`,
        items: ["water_jug"],
        itemQty: { water_jug: 4 },
        exits: { north: "r_south_road", west: "r_shur1", south: "r_zin", east: "r_salt" },
        restable: true,
        restMessage: "You rest by the well of Beersheba.",
        scenery: {
          "altar": (s) => s.flags.vision
            ? ["God's promise, carved into your memory:",
               "\"Don't be afraid to go down into Egypt, for there I will make of you a great nation.\""]
            : "An old stone altar. Isaac, your grandfather, built it here.",
          "well": "A deep, old well. You can LOAD water here."
        },
        events: {
          onEnter: (state) => {
            if (!state.flags.at_beersheba) {
              state.flags.at_beersheba = true;
              return [
                "Jacob stops the caravan at Beersheba. He kneels by the old altar.",
                "\"Israel came to Beersheba, and offered sacrifices to the God of his",
                "father Isaac.\" (Genesis 46:1) Jacob will not go on until he has worshiped."
              ];
            }
            return [];
          }
        }
      }),

      r_zin: wild("r_zin", {
        name: "A Dry Wash",
        description: `A dry stream bed full of sharp stones. It goes nowhere. The wagons can
barely turn around. Beersheba is behind you.`,
        exits: { north: "r_beersheba" },
        events: { onEnter: () => ["This is not the way Joseph's letter describes."] }
      }),

      r_salt: wild("r_salt", {
        name: "The Salt Flats",
        description: `White salt crust, cracked and glaring. Nothing lives here. There is no
road. Beersheba is behind you.`,
        exits: { west: "r_beersheba" },
        events: { onEnter: () => ["This is not the way Joseph's letter describes."] }
      }),

      r_shur1: wild("r_shur1", {
        name: "The Wilderness of Shur",
        description: `Sand and scrub as far as you can see. The oxen plod on. Hills rise on
one side. The children ask, "Are we there yet?"`,
        exits: { east: "r_beersheba", west: "r_shur_well", north: "r_hills" }
      }),

      r_hills: wild("r_hills", {
        name: "Steep Hills",
        description: `The ground rises into steep hills. The wagons cannot climb them.`,
        exits: { south: "r_shur1" },
        events: { onEnter: () => ["This is not the way Joseph's letter describes."] }
      }),

      r_shur_well: wild("r_shur_well", {
        name: "The Well of Shur",
        description: `A well in the wilderness! Palm trees, and cool water. The family cheers.
Beyond the well, the land is sand in every direction.`,
        items: ["water_jug", "bread_loaf"],
        itemQty: { water_jug: 4, bread_loaf: 2 },
        exits: { east: "r_shur1", south: "r_sand1", west: "r_dunes" },
        restable: true,
        restMessage: "You rest under the palms by the Well of Shur.",
        scenery: { "well": "Cool, clear water. You can LOAD water here." },
        events: {
          onEnter: (state) => {
            if (!state.flags.reached_shur) {
              state.flags.reached_shur = true;
              return ["You made it to the Well of Shur! Read the letter to see how far it is to Goshen."];
            }
            return [];
          }
        }
      }),

      r_dunes: wild("r_dunes", {
        name: "The Great Dunes",
        description: `Mountains of soft sand. The wagon wheels sink up to their axles.`,
        exits: { east: "r_shur_well" },
        events: { onEnter: () => ["This is not the way Joseph's letter describes."] }
      }),

      r_sand1: wild("r_sand1", {
        name: "The Long Sands",
        description: `Flat, hot sand. The sun is fierce. The family walks in silence to save
their strength.`,
        exits: { north: "r_shur_well", south: "r_sand2" }
      }),

      r_sand2: wild("r_sand2", {
        name: "The Edge of the Sands",
        description: `The sand is thinner here. Far away you see a line of green — and smoke
from cooking fires. A swampy smell comes from one side.`,
        exits: { north: "r_sand1", west: "r_goshen", east: "r_marsh" }
      }),

      r_marsh: wild("r_marsh", {
        name: "The Marsh",
        description: `Mud and reeds and biting insects. The wagons get stuck.`,
        exits: { west: "r_sand2" },
        events: { onEnter: () => ["This is not the way Joseph's letter describes."] }
      }),

      r_goshen: {
        name: "The Land of Goshen",
        description: `Green fields, flowing canals and good grass for the flocks.
This is Goshen, the best of the land of Egypt.`,
        exits: { east: "r_sand2" },
        events: {
          onEnter: (state) => {
            if (state.flags.reunited) return [];
            state.flags.reunited = true;
            state.room = "r_epilogue";
            return [
              "A cloud of dust on the road — a chariot, racing toward you!",
              "\"Joseph made ready his chariot and went up to meet Israel his father in Goshen.",
              "He presented himself to him and fell on his neck and wept on his neck",
              "a good while.\" (Genesis 46:29)",
              "Jacob: \"Now I have seen your face, and you are still alive!\" (Genesis 46:30)",
              "",
              "Your whole family is safe in Goshen. You brought your father home to Joseph.",
              "",
              "━━━━━━━━━━━━━━━━  SEVENTEEN YEARS LATER  ━━━━━━━━━━━━━━━━"
            ];
          }
        }
      },

      r_epilogue: {
        name: "Joseph's House, Years Later",
        description: `Joseph's house in Egypt. Joseph is an old man now. His father Jacob
lived seventeen good years in Egypt, and then died, blessed and at peace,
and was buried in Canaan. (Genesis 47:28, 50:13)`,
        exits: {},
        people: ["brothers", "children"],
        events: {
          onEnter: (state) => {
            if (state.flags.epilogue_started) return [];
            state.flags.epilogue_started = true;
            switchPlayer("Joseph");
            return [
              "Your brothers come to you, bowing low, their faces pale.",
              "Brothers: \"Now that our father is dead, will you pay us back for the evil we",
              "did to you? Please forgive us. We are your servants.\" (Genesis 50:15-18)",
              "Joseph wept when they spoke to him. What will you say to them?"
            ];
          }
        }
      }
    },

    items: {
      letter: {
        name: "joseph's letter",
        aliases: ["letter"],
        description: "A letter from Joseph, sealed with Pharaoh's ring. You can READ it.",
        takeable: true,
        weight: 0,
        readText: [
          "\"My dear brothers — bring our father and all your households to me in Goshen.",
          "",
          "THE WAY: From Father's tent, go south to the wagons, then take the south",
          "road to Beersheba. Let Father worship there.",
          "From Beersheba, travel two days WEST to the Well of Shur.",
          "From the Well of Shur, travel two days SOUTH, then one day WEST, into Goshen.",
          "",
          "WATER: Our family is 70 people. There is no water between the wells.",
          "One jug of water is enough for 10 people for one day.",
          "The wagons are full of children and old people, and the oxen are tired:",
          "at each well, LOAD only the water you need to reach the next one.",
          "",
          "— Your brother Joseph\""
        ]
      }
    },

    command: (verb, arg, input, state) => {
      const f = state.flags;
      if (verb === "load") { cmdLoadWater(arg || "", state); return true; }
      if (verb === "pray" && state.room === "r_beersheba" && !f.worshiped) {
        f.worshiped = true;
        addNeed("sad", -15);
        printLines([
          "You kneel beside your father at the altar and pray with him.",
          "Night is falling. The family makes camp by the well. It is time to REST."
        ], "narration");
        return true;
      }
      if (verb === "rest" && state.room === "r_beersheba" && f.worshiped && !f.vision) {
        f.vision = true;
        addNeed("tired", -50);
        printLines([
          "In the night, God speaks to Israel in a vision:",
          "God: \"Jacob, Jacob.\"",
          "Jacob: \"Here I am.\"",
          "God: \"I am God, the God of your father. Don't be afraid to go down into Egypt,",
          "for there I will make of you a great nation. I will go down with you into Egypt.",
          "I will also surely bring you up again.\" (Genesis 46:2-4, WEB)",
          "",
          "In the morning, Jacob takes your hands.",
          "Jacob: \"Judah, say God's promise back to me, so we never forget it.",
          "Start with: Don't be afraid...\""
        ], "narration");
        return true;
      }
      if (verb === "say" && arg) {
        if (state.room === "r_tent") {
          print(`You say, "${arg}."`, "response");
          if (!f.told && hasAll(arg, "joseph") && hasAny(arg, "alive", "living", "lives", "is alive", "governor", "ruler")) {
            f.told = true;
            printLines([
              "Judah: \"Joseph is still alive! He is ruler over all the land of Egypt!\"",
              "\"And his heart became numb, for he did not believe them.\" (Genesis 45:26)",
              "Jacob shakes his head. \"Do not tease an old man. Joseph is dead.\""
            ], "narration");
          } else if (f.told && !f.jacob_following && hasAny(arg, "come and see", "come see", "come with me", "come look", "look at the wagons", "see the wagons", "come outside")) {
            f.jacob_following = true;
            print("Jacob slowly gets up, leaning on his staff. \"Show me, then.\" He follows you.", "narration");
          } else if (f.told && !f.believes) {
            print("Jacob: \"Words, words. How can I believe it?\" Maybe he needs to SEE something.", "narration");
          } else if (!f.told) {
            print("Jacob waits to hear your news.", "narration");
          } else {
            print("Jacob: \"Let us go! I want to see my son.\"", "narration");
          }
          return true;
        }
        if (state.room === "r_camp" && f.believes && !f.camp_ready) {
          print(`You say, "${arg}."`, "response");
          const n = findNumber(arg);
          if (!f.counted) {
            if (n === PEOPLE) {
              f.counted = true;
              print("Camp master: \"Seventy! The whole family of Israel. Now — one jug of water is enough for 10 people for one day. How many jugs does the family need each day?\"", "narration");
            } else print("Camp master: \"That is not what my list adds up to. Add all four families together.\"", "narration");
          } else if (n === PER_DAY) {
            f.camp_ready = true;
            print("Camp master: \"Seven jugs a day. Good. Remember that in the wilderness! The family is packed and ready. The wagons are south of Jacob's tent.\"", "narration");
          } else {
            print("Camp master: \"70 people, and each jug is enough for 10 of them. How many jugs?\"", "narration");
          }
          return true;
        }
        if (state.room === "r_beersheba" && f.vision && !f.promise_typed) {
          print(`You say, "${arg}."`, "response");
          checkPromise(arg, state);
          return true;
        }
        if (state.room === "r_epilogue") {
          print(`You say, "${arg}."`, "response");
          sayInEpilogue(arg, state);
          return true;
        }
      }
      return false;
    },

    hint: (state) => {
      const f = state.flags, r = state.room;
      if (r === "r_epilogue") {
        if (!f.forgave) return { id: "forgive", tiers: [
          "Your brothers are afraid you will punish them.",
          "Joseph forgave them and told them not to be afraid.",
          "Type: say do not be afraid"
        ]};
        const q = QUIZ[f.quiz] || QUIZ[0];
        return { id: "quiz" + f.quiz, tiers: [
          "Think back over the whole story.",
          "Try to remember which level this question comes from.",
          `Type: say ${q.a}`
        ]};
      }
      if (!f.told) return { id: "tell", tiers: [
        "Tell your father the great news.",
        "Joseph is alive! Tell Jacob.",
        "In the tent, type: say joseph is alive"
      ]};
      if (!f.believes) return { id: "believe", tiers: [
        "Jacob doesn't believe words alone. What could he SEE?",
        "Pharaoh's wagons are south of the tent. Bring Jacob to see them.",
        "In the tent, type: say come and see. Then walk south."
      ]};
      if (!f.counted) return { id: "count", tiers: [
        "The camp master east of the tent needs to know how many people are going.",
        "Read the camp master's list and add up all four families.",
        "33 + 16 + 14 + 7 = 70. In the camp, type: say 70"
      ]};
      if (!f.camp_ready) return { id: "jugs", tiers: [
        "70 people. One jug is enough for 10 people for one day.",
        "How many groups of 10 are in 70?",
        "70 ÷ 10 = 7. Type: say 7"
      ]};
      if (!f.at_beersheba) return { id: "go", tiers: [
        "Read Joseph's letter.",
        "Beersheba is south of the wagons, down the south road.",
        "From the tent: walk south, walk south, walk south."
      ]};
      if (!f.worshiped) return { id: "worship", tiers: [
        "Jacob wants to worship God at the altar before going on.",
        "Join your father in prayer.",
        "At Beersheba, type: pray"
      ]};
      if (!f.vision) return { id: "night", tiers: [
        "Night has come. The family is camped by the well.",
        "Sleep — God may speak in the night.",
        "At Beersheba, type: rest"
      ]};
      if (!f.promise_typed) return { id: "promise", tiers: [
        "Jacob wants you to say God's promise back to him, word for word.",
        "Inspect altar to see the promise. Type it carefully after SAY.",
        "Type: say dont be afraid to go down into egypt for there i will make of you a great nation"
      ]};
      if (WELLS[r] && !(f.water > 0)) {
        const days = r === "r_beersheba" ? 2 : 3;
        return { id: "water_" + r, tiers: [
          "Count the days to the next stop. Joseph's letter tells you.",
          `It is ${days} days to the next ${r === "r_beersheba" ? "well" : "stop (Goshen)"}. The family drinks 7 jugs a day.`,
          `${days} × 7 = ${days * 7}. Type: load ${days * 7} water`
        ]};
      }
      return { id: "route_" + r, tiers: [
        "Follow Joseph's letter exactly. Read it again.",
        "Count your steps: each step in the wilderness is one day.",
        `From here: ${NEXT_STEP[r] || "follow the letter"}`
      ]};
    }
  });
})();
