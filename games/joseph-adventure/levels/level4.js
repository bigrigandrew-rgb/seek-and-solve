// ─── LEVEL 4: THE PALACE (Genesis 41) ─────────────────────────────────────────
//
//  riverbank     throne_room    storehouse      north_field
//      |              |              |               |
//  palace_garden — palace_hall — granary_road — city_crossing — east_field — far_field
//      |              |                              |
//  scribe_room   magicians_room                 south_field
//
//  Skills: READ, NOTE/NOTES, numbers in TAKE/DROP; patterns, red herrings,
//  division (1 of every 5) and addition.

(() => {
  // Field room -> sacks harvested. Pharaoh's share is 1 of every 5.
  const FIELDS = {
    riverbank:   { sacks: 10, label: "the field by the river" },
    north_field: { sacks: 15, label: "the north field" },
    east_field:  { sacks: 20, label: "the east field" },
    south_field: { sacks: 5,  label: "the south field" },
    far_field:   { sacks: 25, label: "the far field" }
  };
  const TOTAL_SHARE = Object.values(FIELDS).reduce((s, f) => s + f.sacks / 5, 0); // 15

  const collected = (s, id) => !!s.flags["collected_" + id];
  const allCollected = (s) => Object.keys(FIELDS).every(id => collected(s, id));

  function fieldRoom(id, def) {
    const f = FIELDS[id];
    const base = {
      items: ["grain_sack"],
      itemQty: { grain_sack: f.sacks },
      people: ["overseer"],
      scenery: {
        "overseer": (s) => collected(s, id)
          ? "The overseer bows. \"Pharaoh's share from this field is already taken, my lord.\""
          : `The overseer counts the sacks. "This field gave ${f.sacks} sacks this year, my lord."`,
        "sacks": `${f.sacks} sacks of grain are stacked here.`
      },
      beforeTake: (itemId, n, state) => {
        if (itemId !== "grain_sack") return true;
        if (!state.flags.appointed || !isWearing("signet_ring")) {
          print("Overseer: \"Who are you to take Pharaoh's grain? Only the man who wears Pharaoh's ring may do that.\"", "error");
          return false;
        }
        if (collected(state, id)) {
          print("Overseer: \"You have already taken Pharaoh's share. The rest belongs to the farmers.\"", "error");
          return false;
        }
        const share = f.sacks / 5;
        if (n > share) {
          print("Overseer: \"That is more than Pharaoh's share! The farmers need the rest to feed their families. Count again.\"", "error");
          return false;
        }
        if (n < share) {
          print("Overseer: \"That is less than Pharaoh's share. Remember: 1 of every 5 sacks. Count again.\"", "error");
          return false;
        }
        return true;
      },
      afterTake: (itemId, n, state) => {
        if (itemId !== "grain_sack") return;
        state.flags["collected_" + id] = true;
        // The farmers' grain stays behind but can no longer be taken.
        const room = GAME.rooms[id];
        room.items = room.items.filter(i => i !== "grain_sack");
        print(`Overseer: "Yes, my lord — ${n} of ${f.sacks} sacks, one of every five. Take it to Pharaoh's storehouse."`, "success");
      },
      beforeDrop: (itemId, n, state) => {
        if (itemId !== "grain_sack") return true;
        print("Overseer: \"Pharaoh's grain belongs in the storehouse, my lord, not here.\"", "error");
        return false;
      },
      events: {
        onEnter: (state) => {
          if (!state.flags.appointed || collected(state, id)) return [];
          return [`The overseer bows. "My lord, this field gave ${f.sacks} sacks this year. How much is Pharaoh's share?"`];
        }
      }
    };
    const room = Object.assign({}, base, def);
    room.scenery = Object.assign({}, base.scenery, def.scenery || {});
    return room;
  }

  const storedCount = () => GAME.rooms.storehouse.itemQty?.grain_sack || 0;

  function sayInThrone(text, state) {
    const f = state.flags;
    if (!f.credit_god) {
      if (hasAny(text, "not in me", "it is not me", "not me", "god will", "god can", "god gives", "god explains", "only god")) {
        f.credit_god = true;
        printLines([
          "Joseph: \"It is not in me. God will give Pharaoh the answer he needs.\" (Genesis 41:16)",
          "",
          "Pharaoh nods slowly and begins.",
          "Pharaoh: \"In my dream I stood on the bank of the Nile. Out of the river came",
          "SEVEN cows, fat and beautiful, and they ate the reed grass. Then SEVEN other",
          "cows came up after them — thin and ugly, the worst I have ever seen in Egypt.",
          "The thin cows ate up the fat cows! But they were still just as thin as before.\"",
          "",
          "Pharaoh: \"Then I dreamed again. SEVEN heads of grain, full and good, grew on",
          "one stalk. After them SEVEN heads of grain sprouted, thin and dried by the",
          "east wind. The thin heads swallowed up the good heads.\" (Genesis 41:17-24)",
          "",
          "Pharaoh: \"My magicians could not explain it. What does it mean?\"",
          "(Pharaoh will not tell his dream again. You may want to write NOTES.)"
        ], "narration");
        return;
      }
      print("Pharaoh: \"I hear that you can explain dreams. Is that true?\"", "narration");
      print("What would Joseph say? Who really explains dreams?", "system");
      return;
    }
    if (!f.said_plenty || !f.said_famine) {
      if (hasAny(text, "king", "kings", "angry", "daughters", "gods are angry", "river is angry")) {
        print("Pharaoh frowns. \"That is what my magicians said. It does not fit my dream at all.\"", "narration");
        return;
      }
      const n = findNumber(text);
      const years = hasAny(text, "year", "years");
      if (n !== null && n !== 7) {
        print("Pharaoh: \"How many cows were there? How many heads of grain? Count again.\"", "narration");
        return;
      }
      const good = hasAny(text, "plenty", "good", "full", "fat", "rich", "much food", "big harvest", "great harvest");
      const bad = hasAny(text, "famine", "hunger", "hungry", "bad", "thin", "no food", "little food", "starving");
      if (n === 7 && years && good && !f.said_plenty) {
        f.said_plenty = true;
        print("Joseph: \"The seven good cows and the seven good heads of grain are seven years. Seven years of plenty are coming to all of Egypt.\"", "narration");
      }
      if (n === 7 && years && bad && !f.said_famine) {
        f.said_famine = true;
        print("Joseph: \"The seven thin cows and the seven thin heads are seven years too: seven years of famine. The famine will be so bad that the good years will be forgotten.\"", "narration");
      }
      if (f.said_plenty && f.said_famine) {
        printLines([
          "Joseph: \"Pharaoh's two dreams are one. God has shown Pharaoh what He is about to do.\"",
          "",
          "Pharaoh leans forward. \"Then what should I do?\""
        ], "narration");
        return;
      }
      if (n === 7 && !years) { print("Pharaoh: \"Seven what? Seven cows? Seven days?\"", "narration"); return; }
      if (n === 7 && years && (good || bad)) {
        print("Pharaoh: \"Yes... go on. And what about the other cows?\"", "narration");
        return;
      }
      print("Pharaoh: \"But what do the cows and the grain mean?\"", "narration");
      return;
    }
    if (!f.advised) {
      if (hasAny(text, "store", "save", "keep", "gather", "collect") && hasAny(text, "grain", "food", "harvest", "crops")) {
        f.advised = true;
        addToRoom("throne_room", "signet_ring");
        addToRoom("throne_room", "gold_chain");
        printLines([
          "Joseph: \"Let Pharaoh find a wise man and put him over Egypt. During the seven",
          "good years, take one fifth of every harvest and store it in the cities.",
          "Then there will be food during the seven years of famine.\" (Genesis 41:33-36)",
          "",
          "Pharaoh: \"Can we find anyone like this man, who has the Spirit of God?",
          "Since God has shown you all this, there is no one as wise as you.",
          "You will be in charge of my palace and of all Egypt.\" (Genesis 41:38-40)",
          "",
          "Pharaoh takes his signet ring off his own hand and holds it out to you.",
          "A servant brings a gold chain."
        ], "narration");
        return;
      }
      print("Pharaoh: \"The thin cows ate the fat cows. What should Egypt do during the good years?\"", "narration");
      return;
    }
    print("Pharaoh: \"You have my ring. Go and do the work.\"", "narration");
  }

  addLevel({
    number: 4,
    title: "The Palace",
    player: "Joseph",
    start: "palace_hall",
    carryLimit: 6,
    needsRate: 0.3,
    hintCost: { sad: 5, tired: 3 },
    startNeeds: { thirsty: 20, hungry: 20, tired: 10, sad: 10 },
    intro: [
      "Joseph is thirty years old. He has been brought from the prison,",
      "shaved and dressed in clean linen, to stand before Pharaoh, king of Egypt.",
      "In the palace, people will not repeat themselves. Write things down!"
    ],
    newCommands: [
      ["read [thing]",       "Read writing. Example: read wall"],
      ["note [words]",       "Write in your notebook. Example: note seven cows"],
      ["notes",              "Read your notebook"],
      ["take [number] [item]","Take more than one. Example: take 2 grain"],
      ["drop [number] [item]","Drop more than one. Example: drop 2 grain"],
      ["(carry limit)",      "You can carry 6 things at a time"]
    ],

    rooms: {
      palace_hall: {
        name: "The Great Hall of Pharaoh",
        description: `A huge hall with painted pillars shaped like papyrus plants. Servants
hurry past. The throne room is north. The palace garden is west, the granary
road is east, and the magicians' room is south.`,
        exits: { north: "throne_room", west: "palace_garden", east: "granary_road", south: "magicians_room" },
        items: ["bread_loaf", "water_jug"],
        itemQty: { bread_loaf: 4, water_jug: 4 },
        events: {
          onEnter: (state) => {
            if (!state.flags.guard_spoke) {
              state.flags.guard_spoke = true;
              return ["A guard: \"Pharaoh is waiting for you in the throne room, to the north.\""];
            }
            return [];
          }
        }
      },

      throne_room: {
        name: "The Throne Room",
        description: `Pharaoh sits on a golden throne between two stone lions. Courtiers
line the walls, whispering. The great hall is to the south.`,
        exits: { south: "palace_hall" },
        people: ["pharaoh"],
        scenery: {
          "pharaoh": (s) => !s.flags.credit_god
            ? "Pharaoh, king of Egypt, watches you closely. He has had a dream that troubles him."
            : !s.flags.advised ? "Pharaoh waits for your answer. He will not tell his dream twice."
            : "Pharaoh smiles at you. He trusts you with all of Egypt.",
          "throne": "Gold, with lion heads on the arms."
        },
        sayDefault: "Pharaoh waits.",
        events: {
          onEnter: (state) => {
            if (!state.flags.met_pharaoh) {
              state.flags.met_pharaoh = true;
              return [
                "Pharaoh: \"I had a dream, and no one can explain it.",
                "I have heard that when you hear a dream, you can explain it.\" (Genesis 41:15)",
                "Everyone turns to look at you."
              ];
            }
            if (state.flags.advised && !state.flags.appointed) {
              return ["Pharaoh's ring and the gold chain are waiting for you."];
            }
            return [];
          }
        }
      },

      magicians_room: {
        name: "The Magicians' Room",
        description: `Smoke from incense curls toward the ceiling. Scrolls are piled on every
table. Pharaoh's magicians mutter over them and do not look up.
The great hall is to the north.`,
        exits: { north: "palace_hall" },
        scenery: {
          "magicians": "They argue with each other. None of them could explain Pharaoh's dream.",
          "scrolls": "Scrolls full of guesses about Pharaoh's dream. You could READ them."
        },
        readables: {
          "scrolls": [
            "The magicians' guesses:",
            "  \"The seven fat cows are seven kings who will rule Egypt.\"",
            "  \"The Nile is angry with Pharaoh.\"",
            "  \"The thin grain means Pharaoh will have seven daughters.\"",
            "None of these fit the dream. Not one of them explains why the thin ones ate the fat ones."
          ],
          "scroll": "Guesses, guesses. None of them fit Pharaoh's dream."
        }
      },

      palace_garden: {
        name: "The Palace Garden",
        description: `Rows of palms and pools of blue lotus flowers. It is cool and quiet.
The riverbank is to the north and the scribe's room is to the south.
The great hall is east.`,
        exits: { north: "riverbank", south: "scribe_room", east: "palace_hall" },
        restable: true,
        restMessage: "You sit by a lotus pool. The cool shade refreshes you."
      },

      scribe_room: {
        name: "The Royal Scribe's Room",
        description: `Shelves of papyrus rolls and pots of ink. The royal scribe sits
cross-legged, writing. A lesson is painted on the wall.
The palace garden is to the north.`,
        exits: { north: "palace_garden" },
        people: ["scribe"],
        scenery: { "scribe": "The scribe looks up. \"Wise men write things down, my lord. Read the wall.\"" },
        readables: {
          "wall": [
            "THE SCRIBE'S LESSON: PHARAOH'S SHARE",
            "Pharaoh's share is 1 of every 5 sacks.",
            "  5 sacks  →  make 1 group of 5  →  Pharaoh's share is 1",
            "  10 sacks →  make 2 groups of 5 →  Pharaoh's share is 2",
            "So: count how many groups of 5 there are. That is the share.",
            "",
            "Write each field's share in your notebook: note river field 2"
          ],
          "lesson": "Read the wall."
        },
        events: {
          onEnter: (state) => {
            if (!state.flags.scribe_met) {
              state.flags.scribe_met = true;
              return [
                "Scribe: \"Ah, the new governor! Let me teach you two things.\"",
                "Scribe: \"First: wise men write things down. Use NOTE to write and NOTES to read.\"",
                "Scribe: \"Second: read the lesson on my wall before you go to the fields.\""
              ];
            }
            return [];
          }
        }
      },

      riverbank: fieldRoom("riverbank", {
        name: "The Riverbank Field",
        description: `The great river Nile flows past, wide and brown. Reed grass grows at the
edge, just like in Pharaoh's dream. A grain field stretches along the bank.
The palace garden is to the south.`,
        exits: { south: "palace_garden" },
        scenery: {
          "river": "The Nile. Every year it floods and waters the fields of Egypt.",
          "reeds": "Tall reed grass. Cows love to eat it."
        }
      }),

      granary_road: {
        name: "The Granary Road",
        description: `A wide road paved with stone. Carts rumble past. Pharaoh's storehouse is
to the north. The great hall is west. The city crossing is east.`,
        exits: { north: "storehouse", west: "palace_hall", east: "city_crossing" }
      },

      storehouse: {
        name: "Pharaoh's Storehouse",
        description: `A huge building of mud brick with a cool, dark inside. The storehouse
master stands by the door with a tally stick. The granary road is to the south.`,
        exits: { south: "granary_road" },
        people: ["master"],
        restable: true,
        restMessage: "You sit on a sack of grain in the cool dark and rest.",
        items: ["water_jug"],
        itemQty: { water_jug: 3 },
        scenery: {
          "master": () => `The storehouse master: "So far, ${storedCount()} sacks are stored here."`,
          "storehouse master": () => `The storehouse master: "So far, ${storedCount()} sacks are stored here."`
        },
        beforeTake: (itemId) => {
          if (itemId === "grain_sack") { print("The master shakes his head. \"Grain in the storehouse stays in the storehouse.\"", "error"); return false; }
          return true;
        },
        afterDrop: (itemId, n, state) => {
          if (itemId !== "grain_sack") return;
          print(`The master makes ${n} marks on his tally stick.`, "narration");
          if (allCollected(state) && storedCount() === TOTAL_SHARE && !state.flags.asked_total) {
            state.flags.asked_total = true;
            print("Storehouse master: \"That is all five fields! How many sacks did we store this year, in all?\"", "narration");
          }
        }
      },

      city_crossing: {
        name: "The City Crossing",
        description: `Roads meet in the middle of farmland. Fields stretch north, east and south.
The granary road leads back west.`,
        exits: { north: "north_field", east: "east_field", south: "south_field", west: "granary_road" },
        restable: true,
        restMessage: "You rest in the shade of a sycamore tree."
      },

      north_field: fieldRoom("north_field", {
        name: "The North Field",
        description: `Golden wheat as far as you can see. The city crossing is to the south.`,
        exits: { south: "city_crossing" }
      }),

      south_field: fieldRoom("south_field", {
        name: "The South Field",
        description: `A small barley field beside a canal. The city crossing is to the north.`,
        exits: { north: "city_crossing" }
      }),

      east_field: fieldRoom("east_field", {
        name: "The East Field",
        description: `A big field of tall wheat. The far field is further east.
The city crossing is to the west.`,
        exits: { west: "city_crossing", east: "far_field" }
      }),

      far_field: fieldRoom("far_field", {
        name: "The Far Field",
        description: `The biggest field of all, at the edge of the desert. The east field is
back to the west.`,
        exits: { west: "east_field" }
      })
    },

    items: {
      grain_sack: {
        name: "grain sack",
        plural: "grain sacks",
        aliases: ["grain", "sack", "sacks"],
        description: "A heavy sack of grain.",
        takeable: true,
        stackable: true
      },
      signet_ring: {
        name: "signet ring",
        aliases: ["ring"],
        description: "Pharaoh's own ring. Its seal stamps Pharaoh's name. Whoever wears it speaks for Pharaoh.",
        takeable: true,
        wearable: true,
        weight: 0,
        wearText: "You slide Pharaoh's ring onto your finger. Now you speak for Pharaoh.",
        afterWear: (state) => {
          if (state.flags.appointed) return;
          state.flags.appointed = true;
          printLines([
            "",
            "Pharaoh: \"See, I have set you over all the land of Egypt.\" (Genesis 41:41)",
            "Pharaoh: \"The seven good years begin now. Go to my royal scribe first — he is",
            "south of the palace garden. He will teach you how to measure my share.",
            "Then take my share from all five fields and store it in my storehouse.\"",
            "The five fields: the field by the river, and the north, east, far and south fields."
          ], "narration");
        }
      },
      gold_chain: {
        name: "gold chain",
        aliases: ["chain"],
        description: "A heavy chain of gold, a sign of honor from Pharaoh.",
        takeable: true,
        wearable: true,
        weight: 0,
        wearText: "Pharaoh's servant places the gold chain around your neck. (Genesis 41:42)"
      }
    },

    command: (verb, arg, input, state) => {
      if (verb === "say" && arg && state.room === "throne_room") {
        print(`You say, "${arg}."`, "response");
        sayInThrone(arg, state);
        return true;
      }
      if (verb === "say" && arg && state.room === "storehouse" && state.flags.asked_total && !state.levelDone) {
        print(`You say, "${arg}."`, "response");
        const n = findNumber(arg);
        if (n === TOTAL_SHARE) {
          levelComplete([
            "Storehouse master: \"Fifteen! Exactly right. Pharaoh will be pleased.\"",
            "",
            "Year after year the good harvests come, and Joseph stores the grain.",
            "\"Joseph stored up grain in great abundance, like the sand of the sea,",
            "until he stopped measuring it, for it could not be measured.\" (Genesis 41:49)",
            "God gives Joseph two sons: Manasseh and Ephraim. (Genesis 41:51-52)",
            "Then the seven years of plenty end... and the famine begins."
          ]);
        } else if (n !== null) {
          print("Storehouse master: \"Hmm, that is not what my tally stick says. Add up the shares from all five fields.\"", "narration");
        } else {
          print("Storehouse master: \"How many sacks? Give me a number.\"", "narration");
        }
        return true;
      }
      return false;
    },

    hint: (state) => {
      const f = state.flags;
      if (!f.credit_god) return state.room === "throne_room"
        ? { id: "credit", tiers: [
            "Pharaoh thinks Joseph has the power to explain dreams. Who really does?",
            "Give the credit to God. Joseph said: it is not in me.",
            "Type: say it is not in me" ]}
        : { id: "throne", tiers: [
            "Pharaoh is waiting for you.",
            "The throne room is north of the great hall.",
            "From the great hall, walk north." ]};
      if (!f.said_plenty || !f.said_famine) return { id: "interpret", tiers: [
        "Look at your notes: what came in sevens? What happened to the fat ones?",
        "The fat cows and full grain are good years. The thin ones are hungry years.",
        f.said_plenty ? "Type: say seven years of famine" : "Type: say seven years of plenty"
      ]};
      if (!f.advised) return { id: "advise", tiers: [
        "The thin cows ate the fat cows. What should Egypt do in the good years?",
        "Save food during the good years, for the hungry years.",
        "Type: say store grain"
      ]};
      if (!f.appointed) return { id: "ring", tiers: [
        "Pharaoh is giving you something. People must know you speak for him.",
        "Take Pharaoh's ring and wear it.",
        "Type: take ring. Then: wear ring"
      ]};
      if (!f.scribe_met) return { id: "scribe", tiers: [
        "Pharaoh told you to see the royal scribe first.",
        "The scribe's room is south of the palace garden.",
        "From the great hall: walk west, walk south. Then: read wall"
      ]};
      const carrying = countOf("grain_sack");
      const nextField = Object.keys(FIELDS).find(id => !collected(state, id));
      if (nextField && carrying + FIELDS[nextField].sacks / 5 <= 6) {
        const fd = FIELDS[nextField];
        return { id: "field_" + nextField, tiers: [
          "Visit each field and take Pharaoh's share: 1 of every 5 sacks.",
          `${fd.label[0].toUpperCase() + fd.label.slice(1)} has ${fd.sacks} sacks. How many groups of 5 is that?`,
          `${fd.sacks} ÷ 5 = ${fd.sacks / 5}. In ${fd.label}, type: take ${fd.sacks / 5} grain`
        ]};
      }
      if (carrying > 0) return { id: "store", tiers: [
        "Pharaoh's share belongs in the storehouse. You can only carry 6 at a time.",
        "The storehouse is north of the granary road.",
        `In the storehouse, type: drop ${carrying} grain`
      ]};
      return { id: "total", tiers: [
        "The storehouse master asked how many sacks were stored in all.",
        "Add up the shares from all five fields. Check your notes!",
        "2 + 3 + 4 + 1 + 5 = ?  In the storehouse, type: say and the number."
      ]};
    }
  });
})();
