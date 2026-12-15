// ─── LEVEL 2: POTIPHAR'S HOUSE (Genesis 39) ───────────────────────────────────
//
//             potiphar_hall
//                  |
//  potiphar_garden — potiphar_gates (start)
//
//  prison_dead, prison_honor: reached by events, no exits

addLevel({
  number: 2,
  title: "Potiphar's House",
  player: "Joseph",
  start: "potiphar_gates",
  startNeeds: { thirsty: 20, hungry: 20, tired: 15, sad: 30 },
  intro: [
    "Potiphar, captain of Pharaoh's guard, has bought you as a servant.",
    "You follow him through the streets of Egypt to his estate."
  ],

  rooms: {
    potiphar_gates: {
      name: "Potiphar's Estate",
      description: `Tall stone walls surround a grand Egyptian estate. Date palms
line the shaded path. Ahead to the north is the great hall. A peaceful
garden lies to the west. A servant in white linen bows as you pass.
Behind you, the gate to the city has closed.`,
      exits: { north: "potiphar_hall", west: "potiphar_garden" },
      items: ["bread_loaf", "water_jug"],
      itemQty: { bread_loaf: 2, water_jug: 2 },
      restable: true,
      restMessage: "You sit in the shade of the date palms. A servant brings you a cup of water.",
      events: {
        onEnter: (state) => {
          if (!state.flags.arrived_potiphar) {
            state.flags.arrived_potiphar = true;
            return [
              "Potiphar leads you through the gate of his great estate.",
              "Potiphar: \"You will manage my whole household. I trust you, Joseph.\"",
              "Potiphar: \"God is clearly with you, so I am putting everything in your hands.\"",
              "Potiphar: \"The hall, the garden, the storerooms — all yours to care for.\"",
              "He glances back with a serious look.",
              "Potiphar: \"But remember: everything here belongs to me. Touch nothing that is not yours.\"",
              "He strides away on Pharaoh's business.",
              "Explore the hall to the north or the garden to the west."
            ];
          }
          return [];
        }
      }
    },

    potiphar_hall: {
      name: "The Great Hall",
      description: `Tall stone pillars reach up to a painted ceiling of blue and gold.
Woven rugs cover the floor. On a carved wooden table sits a gleaming gold cup —
Potiphar's finest. A jeweled necklace rests on a velvet stand nearby.
The workmanship is beautiful. These are not yours.`,
      exits: { south: "potiphar_gates" },
      items: ["gold_cup", "gem_necklace"],
      afterTake: (itemId, n, state) => {
        if (!GAME.items[itemId].stealable) return;
        state.flags.joseph_stole = true;
        printBlank();
        printLines([
          "As your hand closes around it, you hear footsteps behind you.",
          "A guard steps in from the doorway. He saw everything.",
          "Guard: \"Put that down. You will answer to Potiphar.\"",
          "Your heart sinks. You knew this was wrong.",
          "(Potiphar has you thrown into prison.)"
        ], "narration");
        moveToRoom("prison_dead");
      },
      events: {
        onEnter: (state) => {
          if (!state.flags.hall_warned) {
            state.flags.hall_warned = true;
            return [
              "A small sign hangs on the wall — you cannot read Egyptian well, but a",
              "passing servant translates quietly: \"These belong to the master. Do not touch.\"",
              "You remember Potiphar's words. What is his is his."
            ];
          }
          return [];
        }
      }
    },

    potiphar_garden: {
      name: "The Garden",
      description: `A peaceful garden stretches before you. Lotus flowers float on a
still pool. Date palms cast cool shadows. Butterflies drift from bloom to bloom.
It is quiet here. The estate entrance is back to the east.`,
      exits: { east: "potiphar_gates" },
      exitBlocked: (state) => state.flags.wife_accosted && !state.flags.wife_done,
      exitBlockedMsg: [
        "Potiphar's wife is right here. You cannot simply walk away.",
        "Type FLEE to run away, or FOLLOW WIFE to go with her."
      ],
      events: {
        onEnter: (state) => {
          if (state.flags.arrived_potiphar && !state.flags.wife_accosted && !state.flags.wife_done) {
            state.flags.wife_accosted = true;
            return [
              "You step into the garden to tend the flowers.",
              "Potiphar's wife steps out from behind the palms.",
              "Wife: \"Joseph! Good. I have been hoping to find you alone.\"",
              "Wife: \"Come inside with me. Your master is away. No one will know.\"",
              "She is asking you to do something wrong — to disobey Potiphar and dishonor God.",
              "Something feels very wrong.",
              "You could follow her, or you could flee."
            ];
          }
          return [];
        }
      }
    },

    prison_dead: {
      name: "The Prison",
      description: `Cold stone walls. Iron bars. The smell of damp earth.
Other prisoners sit in the shadows, their faces tired and sad.
The door is locked. There are no exits.`,
      exits: {},
      events: {
        onEnter: (state) => {
          if (!state.flags.prison_dead_narrated) {
            state.flags.prison_dead_narrated = true;
            const reason = state.flags.joseph_stole
              ? "Potiphar's guard caught you taking what was not yours."
              : state.flags.wife_followed
              ? "You made a wrong choice, and Potiphar had you thrown in prison."
              : "Potiphar believed his wife's false story.";
            return [
              reason,
              "You have been thrown in prison.",
              "",
              "This path has come to a dead end.",
              "Sometimes the choices we make close doors that cannot be reopened.",
              "",
              "But even here, God has not forgotten you.",
              "Type RESTART to try this level again."
            ];
          }
          return [];
        }
      }
    },

    prison_honor: {
      name: "The Prison",
      description: `Cold stone walls. Iron bars. But somehow, even here,
you feel that God has not forgotten you. Other prisoners watch you
with curious eyes. A small window lets in a sliver of light from above.`,
      exits: {},
      events: {
        onEnter: (state) => {
          if (!state.flags.prison_honor_narrated) {
            state.flags.prison_honor_narrated = true;
            levelComplete([
              "You chose what was right, even when it was hard.",
              "\"The Lord was with Joseph and gave him success in whatever he did.\"",
              "  — Genesis 39:23"
            ]);
            return [
              "You ran. You did the right thing, even though it cost you everything.",
              "Potiphar was angry. He believed his wife's story, not yours.",
              "The guards led you away in chains.",
              "",
              "But the Lord was with Joseph, even in prison."
            ];
          }
          return [];
        }
      }
    }
  },

  items: {
    gold_cup: {
      name: "gold cup",
      aliases: ["cup"],
      description: `A gleaming cup made of pure gold, engraved with lotus flowers
and the name of Potiphar. Beautiful — and clearly not yours.`,
      takeable: true,
      stealable: true
    },
    gem_necklace: {
      name: "gem necklace",
      aliases: ["necklace"],
      description: `A necklace strung with lapis lazuli and carnelian stones — deep
blue and red. It belongs to Potiphar's household. You have been told not to touch it.`,
      takeable: true,
      stealable: true
    }
  },

  specials: {
    potiphar_garden: {
      "follow wife": (state) => {
        if (!state.flags.wife_accosted) return { lines: ["There is no one here to follow."] };
        if (state.flags.wife_done) return { lines: ["Potiphar's wife is not here."] };
        state.flags.wife_done = true;
        state.flags.wife_followed = true;
        return { lines: [
          "You follow Potiphar's wife inside.",
          "You know it is wrong, but you do it anyway.",
          "Later, Potiphar comes home. His wife tells him a false story.",
          "Potiphar's face goes dark with anger.",
          "Potiphar: \"Take him to the prison!\""
        ], moveToRoom: "prison_dead" };
      },
      ...anyOf(["flee", "run"], (state) => {
        if (!state.flags.wife_accosted) return { lines: ["There is nothing to flee from."] };
        if (state.flags.wife_done) return { lines: ["You are safe here now."] };
        state.flags.wife_done = true;
        state.flags.wife_fled = true;
        return { lines: [
          "\"I will not do this wrong thing!\" you cry out.",
          "You turn and run as fast as you can.",
          "Potiphar's wife grabs your outer robe, but you pull free and keep running.",
          "When Potiphar returns, she holds up your robe and tells a lie.",
          "Potiphar has you thrown in prison.",
          "But you know — and God knows — that you did what was right."
        ], moveToRoom: "prison_honor" };
      }),
      "inspect wife": (state) => {
        if (!state.flags.wife_accosted || state.flags.wife_done) {
          return { lines: ["There is no one here right now."] };
        }
        return { lines: [
          "Potiphar's wife smiles, but her eyes are not kind.",
          "She is asking you to do something that would dishonor Potiphar and dishonor God.",
          "You feel it in your heart: this is not right.",
          "You could flee, or you could follow her."
        ]};
      }
    }
  },

  hint: (state) => {
    const f = state.flags;
    if (state.room === "potiphar_garden" && f.wife_accosted && !f.wife_done) {
      return { id: "wife", tiers: [
        "Potiphar's wife wants you to do something wrong.",
        "When someone tempts you to do wrong, the wise thing is to get away fast.",
        "Type: flee"
      ]};
    }
    if (state.room === "prison_dead") {
      return { id: "dead", tiers: ["This is a dead end. Type RESTART to try the level again."] };
    }
    return { id: "explore", tiers: [
      "Potiphar asked you to look after his house. Explore it, but touch nothing of his.",
      "Have you visited both the hall and the garden?",
      "From the gate, walk west to the garden."
    ]};
  }
});
