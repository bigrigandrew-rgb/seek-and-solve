// ─── LEVEL 5: FAMINE IN CANAAN (Genesis 42–43) ────────────────────────────────
//
//  Same grid as Level 1, changed by famine, with Egypt added to the east.
//
//                          f_dothan
//                             |
//  f_ravine    f_rocky     f_palm                    e_hall
//     |           |           |                         |
//  f_crossroads — f_ridge_w — f_ridge_e — f_desert — e_gate — e_market
//     |
//  f_fields
//     |
//  f_tent (start)
//
//  Skills: exits are no longer listed; SEARCH, BUY, PAY, LOAD; price × quantity,
//  division, doubling, making change; riddle clues that rule places out.

(() => {
  const GRAIN_NEEDED = 12, GRAIN_PRICE = 3, DONKEY_LOAD = 4, DONKEY_PRICE = 5, DOUBLE_SILVER = 72;
  const GIFTS = ["spices", "balm", "honey", "pistachios", "almonds", "myrrh"];
  const GIFT_PLACES = {
    spices: "in Jacob's tent", balm: "at the crossroads", honey: "on the rocky slopes",
    pistachios: "on the ridge road", almonds: "in the withered palm grove", myrrh: "at the fields of Dothan"
  };
  const missingGifts = () => GIFTS.filter(g => !has(g));

  function travel(lines) {
    addNeed("hungry", 8);
    addNeed("thirsty", 10);
    addNeed("tired", 10);
    printBlank();
    printLines(lines, "narration");
  }

  function sayInHall(text, state) {
    const f = state.flags;
    if (!f.simeon_kept) {
      if (hasAny(text, "honest", "not spies", "we are not spies", "came to buy", "buy food", "buy grain", "true men")) {
        f.simeon_kept = true;
        addNeed("sad", 15);
        printLines([
          "Judah: \"We are honest men, all sons of one man. We are not spies.\" (Genesis 42:11)",
          "The governor stares at you. \"We will see. One of you will stay here in prison.",
          "The rest of you, take grain home to your hungry families.",
          "Then bring your youngest brother to me, and I will know you are honest.\"",
          "",
          "The guards take Simeon and tie him up while you watch. (Genesis 42:24)",
          "The governor turns away quickly, as if he is hiding tears.",
          "",
          "A steward steps forward. \"Now. How much grain will you BUY?\""
        ], "narration");
        return;
      }
      print("The governor: \"You are spies! You have come to see where our land is weak!\"", "narration");
      print("Tell him the truth about who you are.", "system");
      return;
    }
    print("The steward: \"Buy your grain, pay for it, and load it. That is all.\"", "narration");
  }

  function sayInTent(text, state) {
    const f = state.flags;
    if (f.back_home && !f.promised) {
      const promise = hasAny(text, "responsible", "surety", "guarantee") ||
        (hasAny(text, "i will", "i myself", "i promise") && hasAny(text, "bring him back", "keep him safe", "take care of him", "protect him", "look after him"));
      if (promise) {
        f.promised = true;
        addToInventory("gift_list");
        addNeed("sad", -15);
        printLines([
          "Judah: \"Send the boy with me. I myself will be responsible for him.",
          "If I do not bring him back to you, let me bear the blame forever.\" (Genesis 43:8-9)",
          "",
          "Jacob is quiet for a long time. Then he sighs.",
          "Jacob: \"If it must be so, then do this. Take the best things of the land as a",
          "gift for the man. I have written them on a list.\" He hands you a gift list.",
          "Jacob: \"And take double the silver: the silver that came back in your sacks,",
          "and the same again to buy grain. My silver chest is here. (Genesis 43:11-12)\"",
          "Jacob: \"May God Almighty give you mercy before the man.\"",
          "",
          "Benjamin will come with you. Gather the gifts and the silver, then go to Egypt."
        ], "narration");
        return;
      }
      if (hasAny(text, "reuben", "sons")) {
        print("Jacob: \"Reuben already offered. No. I need one of you to take responsibility.\"", "narration");
        return;
      }
      print("Jacob: \"Who will be responsible for the boy?\"", "narration");
      return;
    }
    print(f.promised ? "Jacob: \"Go, my son. May God go with you.\"" : "Jacob: \"Go, my son. Egypt is far to the east, past the desert.\"", "narration");
  }

  function cmdBuy(arg, state) {
    const { n, rest, explicit } = parseQty(arg || "");
    const what = rest;
    if (!arg) { print("Buy what? Example: buy 2 donkeys", "error"); return; }
    if (state.room === "e_hall" && hasAny(what, "grain", "sack", "sacks", "grain sacks")) {
      if (!state.flags.simeon_kept) { print("The steward: \"Not until the governor has spoken with you.\"", "error"); return; }
      if (state.flags.grain_paid) { print("You have already bought your grain.", "error"); return; }
      if (!explicit) { print("How many sacks? Example: buy 5 grain", "error"); return; }
      if (n !== GRAIN_NEEDED) {
        print(n < GRAIN_NEEDED
          ? "That is not enough. Jacob said the family needs 12 sacks."
          : "Jacob said 12 sacks. Don't waste the family's silver.", "error");
        return;
      }
      state.flags.pending = { what: "grain", n, price: n * GRAIN_PRICE };
      print(`The steward: "${n} sacks. Grain is ${GRAIN_PRICE} pieces of silver a sack. PAY the right amount."`, "narration");
      return;
    }
    if (state.room === "e_market" && hasAny(what, "donkey", "donkeys")) {
      if (!explicit) { print("How many donkeys? Example: buy 1 donkey", "error"); return; }
      if (n < 1 || n > 5) { print("The trader: \"I have 5 donkeys. How many do you want?\"", "error"); return; }
      state.flags.pending = { what: "donkey", n, price: n * DONKEY_PRICE };
      print(`The trader: "${n} donkey${n > 1 ? "s" : ""}? Donkeys are ${DONKEY_PRICE} silver each. PAY the right amount."`, "narration");
      return;
    }
    print("No one here is selling that.", "error");
  }

  function cmdPay(arg, state) {
    const n = findNumber(arg || "");
    const p = state.flags.pending;
    if (!p) { print("There is nothing to pay for right now.", "error"); return; }
    if (n === null) { print("Pay how much? Example: pay 10 silver", "error"); return; }
    if (n > state.silver) { print(`You only have ${state.silver} pieces of silver.`, "error"); return; }
    if (n < p.price) {
      print(p.what === "grain" ? "The steward counts it. \"That is not enough. Grain is 3 silver a sack.\""
                               : "The trader counts it. \"Not enough! Donkeys are 5 silver each.\"", "error");
      return;
    }
    if (n > p.price) {
      print(p.what === "grain" ? "The steward pushes some back. \"That is too much. Count again: 3 silver for each sack.\""
                               : "The trader laughs. \"Too much! Even I am not that greedy. Count again.\"", "error");
      return;
    }
    state.silver -= n;
    state.flags.pending = null;
    if (p.what === "grain") {
      state.flags.grain_paid = true;
      print(`You pay ${n} pieces of silver. Servants carry out 12 sacks of grain. Now LOAD it onto your donkeys.`, "success");
    } else {
      addToInventory("donkey", p.n);
      print(`You pay ${n} pieces of silver. The trader hands you the rope${p.n > 1 ? "s" : ""}. (${countOf("donkey")} donkeys now)`, "success");
    }
  }

  function cmdLoad(arg, state) {
    if (state.room !== "e_hall" || !state.flags.grain_paid) { print("There is nothing to load here.", "error"); return; }
    if (state.flags.grain_loaded) { print("The grain is already loaded.", "error"); return; }
    const d = countOf("donkey");
    if (d * DONKEY_LOAD < GRAIN_NEEDED) {
      print(d === 0
        ? "You have no donkeys to carry the grain!"
        : `Your ${d} donkey${d > 1 ? "s" : ""} can carry only ${d * DONKEY_LOAD} sacks. You need to carry ${GRAIN_NEEDED}.`, "error");
      print("Donkey traders sell donkeys east of the city gate.", "system");
      return;
    }
    state.flags.grain_loaded = true;
    print(`You load ${GRAIN_NEEDED} sacks onto your ${d} donkeys, ${DONKEY_LOAD} sacks on each one${d * DONKEY_LOAD > GRAIN_NEEDED ? " (one donkey carries less)" : ""}.`, "success");
  }

  function chestSilver(verb, arg, state) {
    if (!/\bsilver\b/.test(arg)) return false;
    if (state.room !== "f_tent") {
      if (verb === "drop") { print("Keep your silver safe! Drop it only in Jacob's chest.", "error"); return true; }
      print("There is no silver here to take.", "error");
      return true;
    }
    if (!state.flags.promised) { print("Jacob: \"That silver is for another day.\"", "error"); return true; }
    const n = findNumber(arg);
    if (n === null || n < 1) { print(`How much? Example: ${verb} 5 silver`, "error"); return true; }
    if (verb === "take") {
      state.silver += n;
      print(`You take ${n} pieces of silver from the chest. You now carry ${state.silver}.`, "response");
    } else {
      if (n > state.silver) { print(`You only have ${state.silver} pieces of silver.`, "error"); return true; }
      state.silver -= n;
      print(`You put ${n} pieces of silver back in the chest. You now carry ${state.silver}.`, "response");
    }
    return true;
  }

  const giftItem = (name, desc) => ({ name, description: desc, takeable: true, weight: 0 });

  addLevel({
    number: 5,
    title: "Famine in Canaan",
    player: "Judah",
    start: "f_tent",
    hideExits: true,
    needsRate: 0.4,
    hintCost: { sad: 6, tired: 4 },
    startSilver: 50,
    startNeeds: { thirsty: 20, hungry: 35, tired: 10, sad: 30 },
    intro: [
      "Many years have passed. Joseph's brothers think he is gone forever.",
      "Now a terrible famine covers the whole earth, even Canaan.",
      "You are Judah, Joseph's older brother — the one who sold him.",
      "From now on, the game will not list the exits. Read each place carefully!"
    ],
    newCommands: [
      ["search",               "Search a place for hidden things (tiring!)"],
      ["buy [number] [thing]", "Buy something. Example: buy 2 donkeys"],
      ["pay [number] silver",  "Pay. Example: pay 10 silver"],
      ["load grain",           "Load grain onto your donkeys"],
      ["(no exits listed)",    "Read each description to find the way"]
    ],

    rooms: {
      f_tent: {
        name: "Jacob's Tent",
        description: (s) => `Jacob's tent feels empty. The storage jars are almost bare.
Old Jacob sits on his mat${s.flags.promised ? "" : ", with young Benjamin close beside him"}.
His silver chest stands in the corner. The tent flap opens to the north, toward the fields.`,
        exits: { north: "f_fields" },
        items: ["barley_cake", "water_jug"],
        itemQty: { barley_cake: 3, water_jug: 2 },
        hidden: ["spices"],
        restable: true,
        restMessage: "You lie down on a mat in your father's tent and rest.",
        people: ["jacob", "benjamin"],
        scenery: {
          "jacob": "Your father is old now. Since Joseph was lost, he holds on to Benjamin tightly.",
          "benjamin": "Benjamin, the youngest — Joseph's only full brother. Jacob will not let him out of his sight.",
          "chest": (s) => s.flags.promised
            ? `Jacob's silver chest. You can TAKE or DROP silver here. You are carrying ${s.silver} pieces.`
            : "Jacob's silver chest. It holds the family's savings."
        },
        events: {
          onEnter: (state) => {
            const f = state.flags;
            if (!f.jacob_sent) {
              f.jacob_sent = true;
              return [
                "Jacob: \"Why do you just look at one another? I have heard there is grain in Egypt.",
                "Go down and buy grain for us, so that we may live and not die.\" (Genesis 42:1-2)",
                "Jacob: \"But Benjamin stays here with me.\"",
                "He hands you a purse with 50 pieces of silver.",
                "Jacob: \"They say grain costs 3 pieces of silver a sack. We need 12 sacks.",
                "Take donkeys from the pen in the fields — each donkey can carry 4 sacks.\"",
                "Your brothers will come with you. Egypt is far to the east."
              ];
            }
            if (f.silver_found && !f.back_home) {
              f.back_home = true;
              addToRoom("f_tent", "barley_cake", 3);
              addToRoom("f_tent", "water_jug", 2);
              addNeed("sad", 10);
              return [
                "You unload the grain and tell Jacob everything: the harsh governor, Simeon in",
                "prison, the silver in the sacks.",
                "Jacob: \"You have taken my children from me! Joseph is gone, Simeon is gone,",
                "and now you want to take Benjamin?\" (Genesis 42:36)",
                "Reuben: \"You may take my own two sons from me if I do not bring him back.\"",
                "Jacob: \"My son will not go down with you.\" (Genesis 42:37-38)",
                "",
                "Weeks pass. The grain from Egypt is eaten. The famine is still terrible.",
                "Jacob: \"Go again. Buy us a little food.\" (Genesis 43:2)",
                "Judah: \"The man warned us: 'You will not see my face unless your brother is with you.'\"",
                "Jacob looks at each of his sons. \"Who will be responsible for the boy?\""
              ];
            }
            return [];
          }
        }
      },

      f_fields: {
        name: "The Dry Fields",
        description: `The green fields of your childhood are cracked and brown. Nothing grows.
A pen of thin donkeys stands by the path. Jacob's tent is to the south.
A dusty road leads north to the crossroads.`,
        exits: { south: "f_tent", north: "f_crossroads" },
        items: ["donkey"],
        itemQty: { donkey: 6 },
        scenery: { "pen": "Six donkeys. Thin, but strong enough to carry grain." }
      },

      f_crossroads: {
        name: "The Crossroads",
        description: `The crossroads where roads meet. The old tree is still here, its
leaves dry, where travelers rest in its shade. The ridge road goes east.
A path runs north toward the old ravine. The fields are back to the south.`,
        exits: { south: "f_fields", east: "f_ridge_w", north: "f_ravine" },
        hidden: ["balm"],
        restable: true,
        restMessage: "You sit in the shade of the old tree, where travelers rest.",
        scenery: { "tree": "An old tree. Travelers have rested under it for years." }
      },

      f_ravine: {
        name: "The Dry Ravine",
        description: `A deep ravine. Once a stream flowed at the bottom; now there is only
cracked mud and white stones. The only way out is back south.`,
        exits: { south: "f_crossroads" }
      },

      f_ridge_w: {
        name: "The Ridge Road",
        description: `The hard-packed ridge road runs east and west between dry hills.
Rocky slopes rise to the north. A few stunted pistachio bushes grow by the road.`,
        exits: { west: "f_crossroads", east: "f_ridge_e", north: "f_rocky" },
        hidden: ["pistachios"]
      },

      f_rocky: {
        name: "The Rocky Slopes",
        description: `Huge boulders block the way up the mountain. Wild bees buzz in the
cracks between the rocks, out of the wind. The ridge road is below you to the south.`,
        exits: { south: "f_ridge_w" },
        hidden: ["honey"],
        scenery: { "bees": "Wild bees, flying in and out of a crack high in the rocks." }
      },

      f_ridge_e: {
        name: "The Eastern Ridge",
        description: `Here the ridge road opens onto a wide, flat plain. To the north,
withered palm trees. To the east, the empty desert and the road to Egypt.
The ridge road runs back west.`,
        exits: { west: "f_ridge_w", north: "f_palm", east: "f_desert" }
      },

      f_palm: {
        name: "The Withered Palm Grove",
        description: `The palm trees still give a little shade, but their fruit is long gone.
The road north leads to Dothan. The eastern ridge is to the south.`,
        exits: { south: "f_ridge_e", north: "f_dothan" },
        hidden: ["almonds"],
        restable: true,
        restMessage: "You rest in the thin shade of the palms."
      },

      f_dothan: {
        name: "The Fields of Dothan",
        description: `The fields of Dothan, empty now. The old dry pit is still here.
You remember the day your brother Joseph was thrown in, crying for help,
and you did nothing. The palm grove is back to the south.`,
        exits: { south: "f_palm" },
        hidden: ["myrrh"],
        scenery: { "pit": "The pit where Joseph was thrown. You look away. Your heart hurts." },
        events: {
          onEnter: (state) => {
            if (!state.flags.dothan_memory) {
              state.flags.dothan_memory = true;
              addNeed("sad", 10);
              return ["\"We are guilty concerning our brother.\" (Genesis 42:21)"];
            }
            return [];
          }
        }
      },

      f_desert: {
        name: "The Edge of the Desert",
        description: `The land turns to sand and stone. The long road to Egypt runs east
across the desert. The eastern ridge is back to the west.`,
        exits: { west: "f_ridge_e", east: "e_gate" },
        scenery: {
          "sack": (s) => {
            if (!s.flags.grain_loaded || s.flags.silver_found) return "Your sack is full of Egyptian grain.";
            s.flags.silver_found = true;
            s.silver += 36;
            addNeed("sad", 10);
            return [
              "You untie your sack. There, at the top of the grain — silver!",
              "Every brother finds his silver. All 36 pieces have come back.",
              "Your hearts sink. \"What is this that God has done to us?\" (Genesis 42:28)",
              `(You now carry ${s.silver} pieces of silver.)`
            ];
          }
        },
        beforeWalk: (dir, state) => {
          const f = state.flags;
          if (dir === "west" && f.grain_loaded && !f.silver_found) {
            print("Your brothers are all opening their sacks. You should check yours too.", "error");
            return true;
          }
          if (dir !== "east") return false;
          if (!f.grain_loaded) {
            if (countOf("donkey") === 0) {
              print("How will you carry grain home without donkeys? The donkey pen is in the fields near home.", "error");
              return true;
            }
            travel(["You and your brothers set out across the desert. Day after day you walk east..."]);
            return false;
          }
          if (!f.promised) {
            print("You cannot go back to Egypt without Benjamin. The governor said so.", "error");
            return true;
          }
          const missing = missingGifts();
          if (missing.length) {
            print("Jacob's list is not complete yet. Read it again, and keep searching.", "error");
            return true;
          }
          if (state.silver !== DOUBLE_SILVER) {
            print(state.silver < DOUBLE_SILVER
              ? "Jacob said to take double the silver. You don't have enough. Count again."
              : "You have more than double the silver. Jacob needs the rest. Count again.", "error");
            return true;
          }
          travel(["With Benjamin, the gifts and double silver, you set out for Egypt once more..."]);
          return false;
        },
        events: {
          onEnter: (state) => {
            if (state.flags.grain_loaded && !state.flags.silver_found) {
              return [
                "That night you stop at a lodging place. Levi opens his sack to feed his donkey.",
                "Levi: \"My silver has been returned! Here it is in my sack!\" (Genesis 42:27-28)",
                "Everyone hurries to open his own sack."
              ];
            }
            return [];
          }
        }
      },

      e_gate: {
        name: "The City Gate of Egypt",
        description: `The great city gate of Egypt. Crowds of hungry travelers from many
lands push past. A public well stands by the gate. The grain hall is north.
Donkey traders shout from the market to the east. The desert road home is west.`,
        exits: { west: "f_desert", north: "e_hall", east: "e_market" },
        items: ["water_jug"],
        itemQty: { water_jug: 3 },
        restable: true,
        restMessage: "You rest in the shade of the city wall.",
        beforeWalk: (dir, state) => {
          if (dir !== "west") return false;
          if (!state.flags.grain_loaded) {
            print("You cannot go home without grain! Your family is starving.", "error");
            return true;
          }
          travel(["You leave Egypt with the grain — but without Simeon. The road home is long."]);
          return false;
        },
        events: {
          onEnter: (state) => {
            if (state.flags.promised) {
              levelComplete([
                "You arrive in Egypt with Benjamin, the gifts and double silver.",
                "When the governor sees Benjamin with you, he tells his steward:",
                "\"Bring these men to my house. They will eat with me at noon.\" (Genesis 43:16)",
                "Your heart pounds. What does this strange Egyptian want with you?"
              ]);
            }
            return [];
          }
        }
      },

      e_hall: {
        name: "The Grain Hall",
        description: `A great hall full of grain sacks stacked to the ceiling. Egyptian
scribes count and measure. The governor of all Egypt stands on a raised floor,
watching every buyer. The city gate is to the south.`,
        exits: { south: "e_gate" },
        items: ["bread_loaf"],
        itemQty: { bread_loaf: 3 },
        people: ["governor", "steward"],
        scenery: {
          "governor": "He is dressed like a prince of Egypt, with a gold chain and Pharaoh's ring. Something about his eyes seems familiar.",
          "steward": "The governor's steward, holding a measuring basket."
        },
        events: {
          onEnter: (state) => {
            if (!state.flags.accused) {
              state.flags.accused = true;
              return [
                "You and your brothers bow down with your faces to the ground. (Genesis 42:6)",
                "The governor looks at you for a long moment. Then he speaks harshly",
                "through an interpreter: \"Where do you come from?\"",
                "\"From Canaan, to buy food.\"",
                "Governor: \"No! You are spies! You have come to see where our land is weak!\" (Genesis 42:9)"
              ];
            }
            return [];
          }
        }
      },

      e_market: {
        name: "The Donkey Market",
        description: `Dust, noise and braying donkeys. A trader with a big grin waves at you.
The city gate is to the west.`,
        exits: { west: "e_gate" },
        people: ["trader"],
        scenery: { "trader": "\"Strong donkeys! Only 5 silver each! BUY one, friend?\"" }
      }
    },

    items: {
      donkey: {
        name: "donkey",
        plural: "donkeys",
        description: "A thin but patient donkey. It can carry 4 sacks of grain.",
        takeable: true,
        stackable: true,
        weight: 0
      },
      barley_cake: {
        name: "barley cake",
        plural: "barley cakes",
        aliases: ["cake", "barley"],
        description: "A small, hard cake of barley. In a famine, it is a treasure.",
        takeable: true,
        stackable: true,
        consumable: "food",
        nourishment: 35
      },
      gift_list: {
        name: "gift list",
        aliases: ["list"],
        description: "Jacob's list of gifts for the governor of Egypt.",
        takeable: true,
        weight: 0,
        readText: [
          "\"Take the best things of the land as a gift for the man.\" (Genesis 43:11)",
          "Jacob has written where each gift can be found:",
          "  1. SPICES — I hid them in my own tent.",
          "  2. BALM — under the tree where travelers rest.",
          "  3. HONEY — high in the rocks, where the bees hide from the wind.",
          "  4. PISTACHIO NUTS — on the ridge road, but NOT where it opens onto the plain.",
          "  5. ALMONDS — under palm trees that give shade but no fruit.",
          "  6. MYRRH — Reuben left it at the place where we last saw Joseph.",
          "Things are hidden. You will have to SEARCH. Searching is tiring, so think first!"
        ]
      },
      spices: giftItem("spices", "A pouch of sweet-smelling spices."),
      balm: giftItem("balm", "A small jar of healing balm."),
      honey: giftItem("honey", "A jar of wild honey."),
      pistachios: giftItem("pistachio nuts", "A bag of pistachio nuts."),
      almonds: giftItem("almonds", "A bag of almonds."),
      myrrh: giftItem("myrrh", "A bundle of fragrant myrrh.")
    },

    command: (verb, arg, input, state) => {
      if ((verb === "take" || verb === "drop") && chestSilver(verb, arg, state)) return true;
      if (verb === "buy") { cmdBuy(arg, state); return true; }
      if (verb === "pay") { cmdPay(arg, state); return true; }
      if (verb === "load") { cmdLoad(arg, state); return true; }
      if (verb === "say" && arg && state.room === "e_hall") {
        print(`You say, "${arg}."`, "response");
        sayInHall(arg, state);
        return true;
      }
      if (verb === "say" && arg && state.room === "f_tent") {
        print(`You say, "${arg}."`, "response");
        sayInTent(arg, state);
        return true;
      }
      return false;
    },

    hint: (state) => {
      const f = state.flags, r = state.room;
      if (!f.grain_loaded) {
        const d = countOf("donkey");
        if (!f.accused && d === 0) return { id: "donkeys", tiers: [
          "Jacob told you how to carry the grain home.",
          "Each donkey carries 4 sacks. You need 12 sacks. How many donkeys?",
          "12 ÷ 4 = 3. In the fields north of the tent, type: take 3 donkeys"
        ]};
        if (!f.accused) return { id: "to_egypt", tiers: [
          "Egypt is far away, past the desert.",
          "The road to Egypt runs east across the desert, past the eastern ridge.",
          "From the crossroads: walk east, walk east, walk east, walk east. Then north into the grain hall."
        ]};
        if (!f.simeon_kept) return { id: "honest", tiers: [
          "The governor thinks you are spies. Tell him the truth.",
          "You are honest men who came only to buy food.",
          "In the grain hall, type: say we are honest men"
        ]};
        if (!f.grain_paid && !f.pending) return { id: "buy", tiers: [
          "Jacob told you how many sacks to buy.",
          "Buy 12 sacks of grain.",
          "In the grain hall, type: buy 12 grain"
        ]};
        if (f.pending) return { id: "pay_" + f.pending.what, tiers: f.pending.what === "grain" ? [
          "Each sack costs 3 pieces of silver.",
          "12 sacks × 3 silver = ?",
          "12 × 3 = 36. Type: pay 36 silver"
        ] : [
          "Each donkey costs 5 pieces of silver.",
          `${f.pending.n} donkeys × 5 silver = ?`,
          `Type: pay ${f.pending.price} silver`
        ]};
        return { id: "load", tiers: [
          "Put the grain on your donkeys.",
          "Type: load grain. If your donkeys cannot carry it all, buy more.",
          `You need ${Math.max(0, Math.ceil((12 - countOf("donkey") * 4) / 4))} more donkeys. The donkey market is east of the city gate: buy 1 donkey, then pay.`
        ]};
      }
      if (!f.silver_found) {
        if (r === "f_desert") return { id: "sack", tiers: [
          "Your brothers are checking their sacks.",
          "Look inside your own sack.",
          "Type: inspect sack"
        ]};
        return { id: "go_home", tiers: [
          "Your family is waiting for the grain.",
          "Home is west, back across the desert.",
          "From the city gate, walk west."
        ]};
      }
      if (!f.back_home) return { id: "to_tent", tiers: [
        "Bring the grain home to Jacob.",
        "Jacob's tent is south of the fields, and the fields are south of the crossroads.",
        "From the desert: west, west, west, south, south."
      ]};
      if (!f.promised) return { id: "promise", tiers: [
        "Jacob will not let Benjamin go. Reuben's offer did not change his mind.",
        "Jacob asked: \"Who will be responsible for the boy?\" Judah answered him.",
        "In the tent, type: say i will be responsible for him"
      ]};
      const missing = missingGifts();
      if (missing.length) {
        const g = missing[0];
        return { id: "gift_" + g, tiers: [
          "Read Jacob's gift list. Each line is a riddle about a place.",
          "Go to the place the list describes, then type: search. You still need: " + missing.map(m => GAME.items[m].name).join(", ") + ".",
          `The ${GAME.items[g].name}: go ${GIFT_PLACES[g]}, type search, then take ${GAME.items[g].name}.`
        ]};
      }
      if (state.silver !== DOUBLE_SILVER) return { id: "silver", tiers: [
        "Jacob said: take double the silver.",
        "Last time you paid 36. Double that is 72. Count what you have now.",
        `You have ${state.silver}. You need 72. At the chest in the tent, ${state.silver < 72 ? "take " + (72 - state.silver) : "drop " + (state.silver - 72)} silver.`
      ]};
      return { id: "depart", tiers: [
        "Everything is ready. Go back to Egypt.",
        "The road east across the desert.",
        "From the tent: north, north, east, east, east, east."
      ]};
    }
  });
})();
