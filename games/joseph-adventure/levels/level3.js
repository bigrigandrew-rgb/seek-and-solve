// ─── LEVEL 3: THE PRISON (Genesis 39:20–40:23, 41:14) ─────────────────────────
//
//  dark_cell    west_cells    royal_cell    window_cell
//      |             |             |              |
//  storeroom — prison_hall — courtyard ——— well_yard
//                    |             |
//              warden_room      kitchen
//
//  Skills: SAY, GIVE, WEAR; carry only 2 things; counting; telling the truth.

(() => {
  // Each prisoner: where he is, what he needs, and the clue you get by inspecting him.
  const PRISONERS = {
    "tall man":  { room: "courtyard",   item: "water_jug",  key: "served_tall",
      clue: "He sweeps the hot courtyard under the blazing sun. His lips are dry and cracked." },
    "thin man":  { room: "west_cells",  item: "bread_loaf", key: "served_thin",
      clue: "He holds his stomach. It growls loudly. He has not eaten since yesterday." },
    "old man":   { room: "window_cell", item: "blanket",    key: "served_old",
      clue: "He sits under a high window. A cold wind blows through it, and he shivers." },
    "quiet man": { room: "dark_cell",   item: "oil_lamp",   key: "served_quiet",
      clue: "He feels along the floor for his supper bowl. It is so dark in here that he cannot see it." }
  };

  const THANKS = {
    "tall man":  "The tall man drinks deeply. \"Thank you, Joseph. I was so thirsty!\"",
    "thin man":  "The thin man tears into the bread. \"God bless you, Joseph.\"",
    "old man":   "The old man wraps the blanket around his shoulders. \"Ah. Warm at last.\"",
    "quiet man": "The lamp's glow fills the cell. The quiet man finds his bowl and smiles."
  };

  const servedCount = (s) => Object.values(PRISONERS).filter(p => s.flags[p.key]).length;

  function giveToPrisoner(who) {
    return (itemId, target, state) => {
      if (target !== who) return null;
      const p = PRISONERS[who];
      if (state.flags[p.key]) return { lines: [`The ${who} already has what he needs. He smiles at you.`] };
      if (itemId !== p.item) {
        return { lines: [`The ${who} shakes his head. "Thank you, but that is not what I need."`] };
      }
      removeFromInventory(itemId);
      state.flags[p.key] = true;
      const lines = [THANKS[who]];
      const left = 4 - servedCount(state);
      if (left > 0) {
        lines.push(`(${left} prisoner${left === 1 ? "" : "s"} still need${left === 1 ? "s" : ""} help.)`);
      } else {
        state.flags.officials_arrived = true;
        addNeed("sad", -20);
        lines.push("",
          "The warden has been watching you work.",
          "Warden: \"Well done, Joseph. Everyone in this prison is cared for.\"",
          "Warden: \"Now listen. Two of Pharaoh's own servants have been sent here —",
          "his chief cupbearer and his chief baker. Pharaoh is angry with them.\"",
          "Warden: \"I have unlocked the empty cell north of the courtyard. Look after them.\"");
      }
      return { lines };
    };
  }

  // Phrases the player might use to ask the officials what is wrong (Gen 40:7).
  const ASK_WHY = (t) => hasAny(t, "why", "what is wrong", "whats wrong", "what is the matter") &&
                         hasAny(t, "sad", "wrong", "matter", "upset", "troubled");

  const officialsHere = (s) => s.room === "royal_cell" && s.flags.officials_arrived && !s.flags.days_passed;

  function sayInRoyalCell(text, state) {
    const f = state.flags;
    if (!f.asked_why) {
      if (ASK_WHY(text)) {
        f.asked_why = true;
        print("Cupbearer: \"We both had dreams last night, and there is no one to tell us what they mean.\"", "narration");
        print("The baker nods sadly. In Egypt, wise men explain dreams. There are none in prison.", "narration");
        return;
      }
      print("The two officials stare at the floor. They do not seem to hear you. Maybe ask what is wrong?", "narration");
      return;
    }
    if (!f.prayed_dreams) {
      print("Cupbearer: \"Can YOU explain dreams?\"", "narration");
      print("You know that explaining dreams is God's work, not yours.", "narration");
      return;
    }
    const n = findNumber(text);
    if (!f.cup_interpreted) {
      if (n === 3 && hasAny(text, "day", "days")) {
        f.cup_interpreted = true;
        printLines([
          "Joseph: \"The three branches are three days. Within three days Pharaoh will",
          "lift up your head and give you back your job. You will put Pharaoh's cup",
          "in his hand, just as you used to.\" (Genesis 40:12-13)",
          "",
          "The cupbearer's face lights up with joy!",
          "",
          "The baker leans forward. \"I had a dream too! Three baskets of white bread",
          "were on my head. In the top basket were all kinds of baked food for Pharaoh,",
          "but the birds were eating it out of the basket.\" (Genesis 40:16-17)",
          "Baker: \"What does mine mean?\""
        ], "narration");
        return;
      }
      if (n !== null) { print("You look at the dream again. Count the branches carefully.", "narration"); return; }
      print("The cupbearer waits. \"What does my dream mean?\" Count what was in it.", "narration");
      return;
    }
    if (!f.baker_counted) {
      if (n === 3 && hasAny(text, "day", "days")) {
        f.baker_counted = true;
        printLines([
          "Joseph: \"The three baskets are three days.\"",
          "Baker: \"Three days! And then I will be set free, like him?",
          "Tell me it is good news!\""
        ], "narration");
        return;
      }
      if (n !== null) { print("Count the baskets in the baker's dream carefully.", "narration"); return; }
      print("The baker waits. \"What does my dream mean?\" Count what was in it.", "narration");
      return;
    }
    if (!f.baker_honest) {
      if (hasAny(text, "yes", "it is good", "good news", "you will be free", "you will be set free")) {
        addNeed("sad", 5);
        printLines([
          "You open your mouth to say yes... and then you stop.",
          "That is not what God showed you. Interpretations belong to God,",
          "and you must tell the truth, even when it is hard. Try again."
        ], "narration");
        return;
      }
      if (hasAny(text, "no", "sorry", "it is not good", "not good news", "bad news")) {
        f.baker_honest = true;
        addNeed("sad", 10);
        printLines([
          "Joseph speaks gently: \"I am sorry. In three days Pharaoh will lift up your",
          "head too — but not to serve him again. Your dream does not end happily.\"",
          "The baker is quiet for a long time. You sit with him, so he is not alone.",
          "Telling the truth was hard. But it was right."
        ], "narration");
        if (!f.asked_remember) print("The cupbearer will leave soon. Is there anything you want to ask him?", "system");
        return;
      }
      print("The baker looks at you hopefully. \"Is it good news?\"", "narration");
      return;
    }
    if (!f.asked_remember) {
      if (hasAny(text, "remember me", "remember joseph", "tell pharaoh about me", "mention me", "dont forget me", "do not forget me")) {
        f.asked_remember = true;
        printLines([
          "Joseph: \"When all goes well with you, remember me. Be kind to me and",
          "tell Pharaoh about me, so he will get me out of this prison.\" (Genesis 40:14)",
          "Cupbearer: \"Of course! I will never forget you, Joseph.\""
        ], "narration");
        return;
      }
      print("The cupbearer smiles. \"You have been kind to us, Joseph.\"", "narration");
      return;
    }
    print("The officials wait with you. There is nothing left to say. Only time will tell.", "narration");
  }

  // Waiting: three days, then two years (Gen 40:20-23, 41:1).
  function doWait(state) {
    const f = state.flags;
    if (!f.officials_arrived || !f.baker_honest) {
      print("You wait. Time passes slowly in prison. There is still work to do.", "response");
      return;
    }
    if (!f.asked_remember) {
      print("You wait. The cupbearer looks at you, ready to go when Pharaoh calls.", "response");
      print("Is there something you wanted to ask him before he goes?", "system");
      return;
    }
    if (!f.days_passed) {
      f.days_passed = true;
      addNeed("sad", 20);
      printLines([
        "One day passes. Two days. Three.",
        "On the third day it is Pharaoh's birthday, and he gives a great feast.",
        "Guards come for the cupbearer — Pharaoh gives him his job back!",
        "Guards come for the baker too. He does not come back.",
        "It happened just as God showed you.",
        "",
        "But the chief cupbearer did not remember Joseph. He forgot him. (Genesis 40:23)"
      ], "narration");
      return;
    }
    if (!f.years_passed) {
      f.years_passed = true;
      addNeed("sad", -30);
      addToRoom("warden_room", "linen_robe");
      printLines([
        "Days turn into months. Months turn into years.",
        "Two whole years pass. (Genesis 41:1)",
        "",
        "Then one morning — running footsteps! The warden bursts in.",
        "Warden: \"Joseph! Pharaoh has sent for you! Quickly — get ready!\"",
        "Warden: \"No one goes before Pharaoh looking like a prisoner.",
        "Shave your beard and put on clean clothes. I have laid out a linen robe",
        "in my room. Pharaoh's messenger is waiting there.\""
      ], "narration");
      return;
    }
    print("Pharaoh is waiting! There is no time to wait now.", "system");
  }

  function checkReady(state) {
    if (state.flags.years_passed && state.flags.shaved && isWearing("linen_robe") && state.room === "warden_room") {
      levelComplete([
        "Pharaoh's messenger looks you over and nods.",
        "Messenger: \"Good. Come quickly. Pharaoh is waiting.\"",
        "You walk out of the prison and into the bright sunlight.",
        "\"They brought him hastily out of the dungeon.\" — Genesis 41:14"
      ]);
      return true;
    }
    return false;
  }

  addLevel({
    number: 3,
    title: "The Prison",
    player: "Joseph",
    start: "prison_hall",
    carryLimit: 2,
    needsRate: 0.5,
    hintCost: { sad: 4 },
    startNeeds: { thirsty: 30, hungry: 30, tired: 20, sad: 40 },
    intro: [
      "Joseph is in Pharaoh's prison, though he did nothing wrong.",
      "\"But the Lord was with Joseph and showed him kindness.\" (Genesis 39:21)",
      "The warden has noticed that Joseph can be trusted."
    ],
    newCommands: [
      ["say [words]",          "Speak. Example: say hello"],
      ["give [item] to [who]", "Give something. Example: give bread to thin man"],
      ["wear [item]",          "Put on clothing"],
      ["(carry limit)",        "You can only carry 2 things at a time now"]
    ],

    rooms: {
      prison_hall: {
        name: "The Prison Hall",
        description: `A long stone hall with torches on the walls. Cells line the
north side. The warden's room is to the south, the storeroom is to the
west, and the courtyard is to the east.`,
        exits: { north: "west_cells", south: "warden_room", west: "storeroom", east: "courtyard" },
        events: {
          onEnter: (state) => {
            if (!state.flags.warden_spoke) {
              state.flags.warden_spoke = true;
              return [
                "The warden hands you a ring of keys.",
                "Warden: \"Joseph, I am putting you in charge of the prisoners.\"",
                "Warden: \"Four of them need something today. Find out what each one needs,",
                "and give it to him. You will find what you need around the prison.\"",
                "Tip: INSPECT each prisoner to learn what he needs. Then GIVE it to him."
              ];
            }
            return [];
          }
        }
      },

      west_cells: {
        name: "The West Cells",
        description: `A row of small cells with straw on the floor. A thin man sits on a bench,
holding his stomach. The hall is to the south.`,
        exits: { south: "prison_hall" },
        people: ["thin man"],
        scenery: { "thin man": PRISONERS["thin man"].clue },
        onGive: giveToPrisoner("thin man")
      },

      dark_cell: {
        name: "The Dark Cell",
        description: `This cell has no window at all. It is so dark you can barely see.
A quiet man sits in the corner. The storeroom is to the south.`,
        exits: { south: "storeroom" },
        people: ["quiet man"],
        scenery: { "quiet man": PRISONERS["quiet man"].clue },
        onGive: giveToPrisoner("quiet man")
      },

      window_cell: {
        name: "The Window Cell",
        description: `A cell with one small, high window. A chilly wind whistles through it.
An old man huddles beneath it. The well yard is to the south.`,
        exits: { south: "well_yard" },
        people: ["old man"],
        scenery: { "old man": PRISONERS["old man"].clue, "window": "Too high to reach, and the wind comes straight through it." },
        onGive: giveToPrisoner("old man")
      },

      storeroom: {
        name: "The Storeroom",
        description: `Shelves of old pots, rope and folded cloth. It smells of dust.
A dark cell is to the north. The hall is to the east.`,
        exits: { north: "dark_cell", east: "prison_hall" },
        items: ["blanket", "razor"]
      },

      courtyard: {
        name: "The Prison Courtyard",
        description: `A dusty courtyard open to the hot sky. A tall man sweeps the ground.
A heavy cell door is to the north. The kitchen is to the south. The hall is
west, and the well yard is east.`,
        exits: { north: "royal_cell", south: "kitchen", west: "prison_hall", east: "well_yard" },
        people: ["tall man"],
        scenery: {
          "tall man": PRISONERS["tall man"].clue,
          "door": (s) => s.flags.officials_arrived ? "The door stands open now." : "Locked. The cell beyond has been swept clean, as if waiting for someone important."
        },
        onGive: giveToPrisoner("tall man"),
        beforeWalk: (dir, state) => {
          if (dir === "north" && !state.flags.officials_arrived) {
            print("The heavy door is locked. The cell beyond has been swept clean, as if waiting for someone important.", "error");
            return true;
          }
          return false;
        }
      },

      well_yard: {
        name: "The Well Yard",
        description: `A stone well stands in the corner of the yard. Clay jugs are lined
up beside it, already filled. A cell with a high window is to the north.
The courtyard is to the west.`,
        exits: { north: "window_cell", west: "courtyard" },
        items: ["water_jug"],
        itemQty: { water_jug: 9 },
        restable: true,
        restMessage: "You sit on the cool stones by the well and rest a while."
      },

      kitchen: {
        name: "The Prison Kitchen",
        description: `A smoky room with a clay oven. Loaves of flatbread are stacked on a
table. The courtyard is to the north.`,
        exits: { north: "courtyard" },
        items: ["bread_loaf"],
        itemQty: { bread_loaf: 9 }
      },

      warden_room: {
        name: "The Warden's Room",
        description: (s) => s.flags.years_passed
          ? `The warden's room. Pharaoh's messenger waits here, tapping his foot.
The hall is to the north.`
          : `A small room with a table covered in clay tablets. An oil lamp sits on a
shelf. The hall is to the north.`,
        exits: { north: "prison_hall" },
        items: ["oil_lamp"],
        restable: true,
        restMessage: "You sit on the warden's bench for a moment and close your eyes.",
        scenery: {
          "messenger": (s) => s.flags.years_passed ? "He looks you up and down. \"Shaved and in clean linen, please. Pharaoh is waiting!\"" : null
        },
        events: { onEnter: (state) => { checkReady(state); return []; } }
      },

      royal_cell: {
        name: "The Royal Cell",
        description: (s) => s.flags.days_passed
          ? `The cell is empty now. The cupbearer and the baker are gone.
The courtyard is to the south.`
          : `A clean cell kept for important prisoners. Pharaoh's chief cupbearer and
chief baker sit on the floor. Their faces are sad. The courtyard is to the south.`,
        exits: { south: "courtyard" },
        people: ["cupbearer", "baker"],
        scenery: {
          "cupbearer": (s) => {
            if (s.flags.days_passed) return null;
            if (!s.flags.prayed_dreams) return "He wears fine clothes, but his face is sad and troubled.";
            return "His dream: a vine with THREE branches. It budded, blossomed and grew ripe grapes. He squeezed the grapes into Pharaoh's cup and put it in Pharaoh's hand.";
          },
          "baker": (s) => {
            if (s.flags.days_passed) return null;
            if (!s.flags.cup_interpreted) return "Flour is still on his hands. He looks worried.";
            return "His dream: THREE baskets of bread on his head. Birds were eating Pharaoh's food out of the top basket.";
          }
        },
        events: {
          onEnter: (state) => {
            if (!state.flags.officials_met && officialsHere(state)) {
              state.flags.officials_met = true;
              return ["The two officials barely look up. Something is troubling them."];
            }
            return [];
          }
        }
      }
    },

    items: {
      blanket: {
        name: "wool blanket",
        aliases: ["blanket"],
        description: "A thick, scratchy wool blanket. Warm.",
        takeable: true
      },
      oil_lamp: {
        name: "oil lamp",
        aliases: ["lamp"],
        description: "A small clay oil lamp with a steady flame.",
        takeable: true
      },
      razor: {
        name: "razor",
        description: "A bronze razor for shaving. Prisoners are not allowed to keep these, but you are trusted.",
        takeable: true
      },
      linen_robe: {
        name: "linen robe",
        aliases: ["robe"],
        description: "A clean robe of white Egyptian linen — fit to wear before Pharaoh.",
        takeable: true,
        wearable: true,
        beforeWear: (state) => {
          if (!state.flags.shaved) {
            print("Shave first! You do not want hair all over a clean robe.", "error");
            return false;
          }
          return true;
        },
        wearText: "You put on the clean linen robe. You hardly look like a prisoner at all.",
        afterWear: (state) => {
          if (!checkReady(state)) print("Now go to the warden's room, where Pharaoh's messenger is waiting.", "system");
        }
      }
    },

    command: (verb, arg, input, state) => {
      if (verb === "say" && arg && officialsHere(state)) {
        print(`You say, "${arg}."`, "response");
        sayInRoyalCell(arg, state);
        return true;
      }
      if (verb === "pray" && officialsHere(state) && state.flags.asked_why && !state.flags.prayed_dreams) {
        state.flags.prayed_dreams = true;
        addNeed("sad", -10);
        printLines([
          "You bow your head and ask God for wisdom.",
          "Joseph: \"Do not interpretations belong to God? Please tell me your dreams.\" (Genesis 40:8)",
          "",
          "The cupbearer speaks first. \"In my dream a vine was in front of me.",
          "On the vine were three branches. As soon as it budded, it blossomed,",
          "and its clusters became ripe grapes. Pharaoh's cup was in my hand.",
          "I took the grapes, squeezed them into Pharaoh's cup, and put the cup in his hand.\"",
          "Cupbearer: \"What does it mean?\""
        ], "narration");
        return true;
      }
      if (verb === "wait") { doWait(state); return true; }
      if (verb === "shave") {
        if (!has("razor")) { print("You need a razor to shave.", "error"); return true; }
        if (!state.flags.years_passed) { print("You are not going anywhere special. Maybe later.", "response"); return true; }
        if (state.flags.shaved) { print("You have already shaved.", "response"); return true; }
        state.flags.shaved = true;
        print("You shave off your beard carefully. Your face feels cool and clean.", "response");
        return true;
      }
      if (verb === "give" && state.room === "royal_cell") {
        print("The officials do not need things. They need someone to listen.", "response");
        return true;
      }
      return false;
    },

    hint: (state) => {
      const f = state.flags;
      const unserved = Object.entries(PRISONERS).find(([, p]) => !f[p.key]);
      if (unserved) {
        const [who, p] = unserved;
        const where = { courtyard: "courtyard", west_cells: "west cells", window_cell: "window cell", dark_cell: "dark cell" }[p.room];
        const source = { water_jug: "the well yard", bread_loaf: "the kitchen", blanket: "the storeroom", oil_lamp: "the warden's room" }[p.item];
        return { id: "serve_" + who, tiers: [
          "Four prisoners each need one thing. Inspect each one to find out what.",
          `The ${who} in the ${where}: ${p.clue} What would help him? Look in ${source}.`,
          `Take the ${GAME.items[p.item].name} from ${source}, then: give ${GAME.items[p.item].name} to ${who}`
        ]};
      }
      if (!f.asked_why) return { id: "ask", tiers: [
        "Pharaoh's officials are in the cell north of the courtyard. They look sad. Find out why.",
        "Ask them a question with SAY.",
        "In their cell, type: say why are you sad"
      ]};
      if (!f.prayed_dreams) return { id: "pray", tiers: [
        "Joseph knew who explains dreams — and it was not Joseph.",
        "Interpretations belong to God. Talk to Him first.",
        "Type: pray"
      ]};
      if (!f.cup_interpreted) return { id: "cup", tiers: [
        "Count the parts of the cupbearer's dream. (Inspect cupbearer to hear it again.)",
        "There were three branches. In Joseph's answer, each branch stands for one day.",
        "Type: say three days"
      ]};
      if (!f.baker_counted) return { id: "baker", tiers: [
        "Count the parts of the baker's dream. (Inspect baker to hear it again.)",
        "There were three baskets. Each basket stands for one day.",
        "Type: say three days"
      ]};
      if (!f.baker_honest) return { id: "honest", tiers: [
        "Is the baker's dream good news? Think about what happened to the bread.",
        "Joseph always told the truth, even when it was hard to hear.",
        "Type: say no"
      ]};
      if (!f.asked_remember) return { id: "remember", tiers: [
        "Joseph asked the cupbearer for a favor before he left.",
        "He asked the cupbearer to tell Pharaoh about him.",
        "Type: say remember me"
      ]};
      if (!f.years_passed) return { id: "wait", tiers: [
        "Now there is nothing to do but trust God.",
        "Time needs to pass — a lot of time.",
        "Type: wait (more than once)"
      ]};
      return { id: "ready", tiers: [
        "Pharaoh wants to see you. You must look your best.",
        "Find a razor and the linen robe. Shave first, then dress. Then go to the warden's room.",
        "take razor (storeroom), shave, take robe (warden's room), wear robe."
      ]};
    }
  });
})();
