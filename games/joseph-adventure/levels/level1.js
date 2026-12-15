// ─── LEVEL 1: CANAAN TO EGYPT (Genesis 37) ────────────────────────────────────
//
//                     dothan_fields
//                          |
//  valley_path  rocky_slopes  palm_grove
//      |             |            |
//  dothan_road — ridge_road_west — ridge_road_east — open_desert
//      |
//  canaan_fields
//      |
//  canaan_home (start)
//
//  the_pit (event) -> merchants_camp area:
//  desert_road — merchants_camp — flee_east
//      |
//  egypt_road ⟲  -> (camel event) -> egypt_market (end)

addLevel({
  number: 1,
  title: "Canaan to Egypt",
  player: "Joseph",
  start: "canaan_home",
  startNeeds: { thirsty: 20, hungry: 15, tired: 10, sad: 15 },
  intro: [
    "The year is around 1700 BC. You are Joseph, son of Jacob,",
    "beloved of your father and blessed with dreams from God.",
    "Your story is about to begin."
  ],

  rooms: {
    canaan_home: {
      name: "Jacob's House in Canaan",
      restable: true,
      restMessage: "You lie down on your sleeping mat. The familiar smells of home wrap around you like a blanket.",
      itemQty: { food_bag: 20, water_jug: 4 },
      description: `You are inside your father Jacob's tent. Sunlight filters through the
woven walls. Your father sits nearby, his eyes full of love for you.
On a wooden chest rests your coat — a gift from your father, woven
with every color of the rainbow. Your brothers have left for the fields.`,
      exits: { north: "canaan_fields" },
      items: ["coat", "food_bag", "water_jug"],
      afterTake: (itemId, n, state) => { if (itemId === "coat") state.flags.coat_given = true; },
      events: {
        onEnter: (state) => {
          if (!state.flags.coat_given) {
            return ["Jacob speaks gently: \"My son Joseph, take your coat.\"",
                    "\"Go check on your brothers in the fields.\""];
          }
          return [];
        }
      }
    },

    canaan_fields: {
      name: "The Fields of Canaan",
      description: `Broad green fields stretch before you under a bright sky.
Sheep graze in the distance. A dusty road leads north toward Dothan.
The path home lies to the south.`,
      exits: { south: "canaan_home", north: "dothan_road" }
    },

    dothan_road: {
      name: "A Dusty Crossroads",
      description: `Several paths meet here under a wide open sky. The air is dry
and still. A few scraggly trees offer little shade. Roads lead north,
east, and back south toward home.`,
      exits: { south: "canaan_fields", east: "ridge_road_west", north: "valley_path" },
      items: ["water_jug"],
      events: {
        onEnter: (state) => {
          if (!state.flags.met_stranger) {
            state.flags.met_stranger = true;
            return [
              "A stranger resting under a tree stands up to greet you.",
              "Stranger: \"Are you looking for your brothers? I saw them today.\"",
              "Stranger: \"They went east along the ridge road, then north toward Dothan.\"",
              "He points east and sits back down."
            ];
          }
          return [];
        }
      }
    },

    valley_path: {
      name: "Edge of the Ravine",
      description: `The path ends at the lip of a deep ravine. You peer down into
the shadows below — there is no way across and no way down safely.
You scan the hills in every direction. No flocks. No smoke. No brothers.
This is not the right way.`,
      exits: { south: "dothan_road" }
    },

    ridge_road_west: {
      name: "The Ridge Road",
      description: `A hard-packed road runs east through dry yellow grass. Rocky
hills rise sharply to the north. The crossroads lies back to the west.`,
      exits: { west: "dothan_road", east: "ridge_road_east", north: "rocky_slopes" }
    },

    rocky_slopes: {
      name: "Rocky Slopes",
      description: `Enormous boulders tumble down from a steep mountainside. The
path disappears into the rocks — there is no way through and no way up.
You can see far in every direction from here. Dry hills, empty sky.
Your brothers are nowhere in sight.`,
      exits: { south: "ridge_road_west" }
    },

    ridge_road_east: {
      name: "The Eastern Ridge",
      description: `The ridge road opens onto a wide plain. To the north the hills
of Dothan are finally visible — and thin smoke rising from a campfire.
A cluster of palm trees stands just ahead. To the east the land stretches
flat and featureless.`,
      exits: { west: "ridge_road_west", north: "palm_grove", east: "open_desert" }
    },

    palm_grove: {
      name: "Shade of the Palm Trees",
      restable: true,
      restMessage: "You lean against a palm trunk and close your eyes. A cool breeze moves through the fronds. You feel steadier.",
      description: `A small cluster of tall palms offers welcome shade. The ground
here is softer than the road. Dothan is just to the north — you can
almost hear the flocks. The ridge road lies back to the south.`,
      exits: { south: "ridge_road_east", north: "dothan_fields" }
    },

    open_desert: {
      name: "The Open Desert",
      description: `The plain gives way to empty desert. No trees, no water, no
people. Heat shimmers off the cracked ground. You shade your eyes and
look as far as you can — nothing. Your brothers are certainly not here.`,
      exits: { west: "ridge_road_east" }
    },

    dothan_fields: {
      name: "The Fields of Dothan",
      description: `You arrive at the fields of Dothan. Your brothers are here
with the flocks, gathered near a fire. A dry pit — an empty cistern —
yawns open in the earth nearby. Your brother Reuben stands a little apart,
looking troubled.`,
      exits: { south: "palm_grove" },
      items: ["stone"],
      events: {
        onEnter: (state) => {
          if (!state.flags.brothers_seen) {
            state.flags.brothers_seen = true;
            if (state.inventory.includes("coat")) {
              state.flags.pushed_in_pit = true;
              state.room = "the_pit";
              return [
                "Your brothers see you coming from far off.",
                "Simeon: \"Here comes the dreamer!\"",
                "Levi: \"Let us see what becomes of his dreams.\"",
                "Reuben steps forward quietly, looking worried.",
                "Reuben: \"Do not harm him. Throw him into the pit — nothing more.\"",
                "Before you can speak, your brothers rush toward you."
              ];
            }
            state.flags.brothers_no_coat = true;
            addNeed("sad", 25);
            return [
              "Your brothers do not recognize you without your coat.",
              "You watch from a distance, your heart heavy.",
              "These are your brothers — you love them — but they do not know you.",
              "Simeon laughs loudly at something. Levi throws a stone into the pit.",
              "Reuben sits apart, staring at the ground.",
              "You could REVEAL yourself to them, or simply walk away."
            ];
          }
          return [];
        }
      }
    },

    the_pit: {
      name: "Inside the Pit",
      description: `The world has gone dark. You are at the bottom of a dry pit.
The walls are stone and earth. Far above you can see a circle of sky.
Your coat is gone. You can hear your brothers eating and talking above.
In the dim light you notice a small clay lamp on a ledge.`,
      exits: {},
      items: ["clay_lamp"],
      events: {
        onEnter: (state) => {
          if (!state.flags.in_pit_narrated) {
            state.flags.in_pit_narrated = true;
            const hadCoat = state.inventory.includes("coat");
            state.inventory = state.inventory.filter(i => i !== "coat");
            addNeed("sad", 30);
            addNeed("thirsty", 15);
            const lines = hadCoat
              ? ["Your brothers seize you and strip off your coat!", "(Your coat has been taken.)"]
              : ["Your brothers seize you!"];
            return [
              ...lines,
              "They lower you into the empty pit.",
              "It is dark. It is lonely. You pray.",
              "Tip: inspect the lamp, then wait for something to change..."
            ];
          }
          return [];
        }
      }
    },

    merchants_camp: {
      name: "Ishmaelite Merchants' Camp",
      restable: true,
      restMessage: "You sit against a palm tree and close your eyes. The camels breathe slowly nearby.",
      description: `You have been pulled from the pit and sold to a group of
Ishmaelite merchants traveling to Egypt. Their camels are loaded with
spices and balm. The merchants are kind but firm. A cart sits ready.
To get to Egypt you will travel west, then south, on a long road.
You look to the east. Perhaps there's still a chance to flee...`,
      exits: { west: "desert_road", east: "flee_east" },
      items: ["bread_loaf"],
      events: {
        onEnter: (state) => {
          if (!state.flags.sold_narrated) {
            state.flags.sold_narrated = true;
            addNeed("sad", 20);
            return [
              "Judah: \"What profit is it if we kill our brother?\"",
              "\"Let us sell him to these Ishmaelites.\"",
              "The merchants pay twenty pieces of silver.",
              "You are free from the pit, but far from home.",
              "Judah takes your coat to show your father."
            ];
          }
          return [];
        }
      }
    },

    flee_east: {
      name: "East of the Camp",
      description: `Rocky scrubland stretches east. A large man leans against a
boulder, arms folded, watching you with flat, unreadable eyes.
The camel train is back to the west.`,
      exits: { west: "merchants_camp" },
      events: {
        onEnter: (state) => {
          state.room = "merchants_camp";
          if (!state.flags.flee_caught) {
            state.flags.flee_caught = true;
            addNeed("tired", 20);
            addNeed("sad", 15);
            return [
              "You break away from the camel train and run east, heart pounding.",
              "But a rough, bearded man — bigger than any of the merchants —",
              "steps out from behind a boulder.",
              "He grabs your arm like iron.",
              "Stranger: \"Going somewhere, boy?\"",
              "He marches you back to the camel train without another word.",
              "The merchants barely look up.",
              "(You are back at the camp. The road to Egypt is west.)"
            ];
          }
          return [
            "The big man is still watching from his boulder.",
            "He points back toward the camp. You turn around."
          ];
        }
      }
    },

    desert_road: {
      name: "The Desert Road",
      description: `The camel train moves steadily west along a dusty road. The
desert stretches in every direction. The sun beats down on you. The merchants are quiet,
but you can feel their eyes on you. You look back east at the camp —
it is getting smaller and smaller. You are leaving it all behind.`,
      exits: { east: "merchants_camp", south: "egypt_road" }
    },

    egypt_road: {
      name: "The Road to Egypt",
      description: `The desert stretches in every direction. The long road leads south toward Egypt.
The merchants are quiet, but you can feel their eyes on you. You look back north at the camp —
it is getting smaller and smaller. You are leaving it all behind.
Every step you take, it seems the road goes on endlessly.
The sun is fierce but you walk with hope in your heart.`,
      exits: { north: "desert_road", south: "egypt_road" },
      // Walking south while worn out: after 3 tries the merchants carry you.
      beforeWalk: (dir, state) => {
        const n = state.needs;
        const blocked = n.hungry >= 100 || n.thirsty >= 100 || n.tired >= 100;
        if (dir !== "south" || !blocked || state.flags.on_camel) return false;
        state.flags.egypt_road_failed_walks = (state.flags.egypt_road_failed_walks || 0) + 1;
        if (state.flags.egypt_road_failed_walks >= 3) {
          state.flags.on_camel = true;
          state.needs.tired = 85;
          state.needs.hungry = 85;
          state.needs.thirsty = 85;
          state.inventory = [];
          printBlank();
          printLines([
            "Your legs give out. You fall to your knees in the dust.",
            "A guard shouts something. Two merchants lift you onto a camel.",
            "\"He will be no use to us dead,\" one mutters.",
            "You are too weak to resist. The camel's slow rhythm carries you south.",
            "Walk south to continue into Egypt.",
          ], "narration");
          return true;
        }
        print(n.hungry >= 100 ? "You are too hungry to walk on."
            : n.thirsty >= 100 ? "You are too thirsty to walk on."
            : "You are too tired to walk on.", "error");
        print("You stumble. The merchants glare at you.", "narration");
        return true;
      },
      events: {
        onEnter: (state) => {
          if (state.flags.on_camel) {
            state.room = "egypt_market";
            return [
              "The camel sways beneath you. You drift in and out of sleep.",
              "Through half-closed eyes you see enormous stone buildings rising ahead.",
              "The great city of Egypt.",
            ];
          }
          state.flags.egypt_road_steps = (state.flags.egypt_road_steps || 0) + 1;
          const step = state.flags.egypt_road_steps;
          addNeed("tired", 18);
          addNeed("thirsty", 15);
          addNeed("hungry", 10);
          addNeed("sad", 5);
          const messages = [
            ["The road stretches endlessly south.", "Your sandals scrape the hot stones."],
            ["The sun beats down without mercy.", "One foot in front of the other."],
            ["A merchant mutters something you cannot understand.", "You keep walking."],
            ["You think of your father, far away in Canaan.", "You keep walking."],
            ["The desert shimmers in the heat.", "Still the road goes on."],
            ["Your mouth is dry. Your feet ache.", "Still you walk."],
            ["The merchant's camels groan and plod ahead.", "You follow."],
            ["You wonder how much farther Egypt can be.", "The answer is: farther."],
            ["A hawk circles high overhead.", "You are very small in this desert."],
            ["The rope around your wrists chafes. You ignore it.", "Keep walking."],
          ];
          return messages[(step - 1) % messages.length];
        }
      }
    },

    egypt_market: {
      name: "The Market of Egypt",
      description: `The great city of Egypt rises around you — enormous stone buildings,
busy markets, people in white linen. You are standing in a marketplace.
There is food and water for sale, but you have no money. You are a slave in a foreign land.
The merchants have pity on you and offer to give you a little food and water.
A man named Potiphar, captain of Pharaoh's guard, is inspecting servants.
He notices you. A scroll lies rolled up on a merchant's table.`,
      exits: {},
      items: ["scroll", "bread_loaf", "water_jug"],
      itemQty: { bread_loaf: 2, water_jug: 2 },
      restable: true,
      restMessage: "You sink to the ground against a market stall. The noise of Egypt surrounds you, but for a moment you close your eyes.",
      events: {
        onEnter: (state) => {
          if (!state.flags.potiphar_seen) {
            state.flags.potiphar_seen = true;
            levelComplete([
              "You have reached Egypt.",
              "Potiphar will take you to his estate.",
              "\"The Lord was with Joseph, and he prospered.\" — Genesis 39:2"
            ]);
            return [
              "Potiphar watches you carefully.",
              "Potiphar: \"This young man has something about him.\"",
              "Potiphar: \"God is with him. I will buy him for my household.\""
            ];
          }
          return [];
        }
      }
    }
  },

  items: {
    coat: {
      name: "coat of many colors",
      aliases: ["coat"],
      description: `A beautiful robe woven in stripes of red, blue, gold, and
green. Your father Jacob made it for you as a sign of his great love.
It is the most precious thing you own.`,
      takeable: true
    },
    water_jug: {
      name: "water jug",
      plural: "jugs of water",
      aliases: ["water", "jug"],
      description: `A clay jug, still cool to the touch. It holds fresh water —
a welcome thing on a long, dry road.`,
      takeable: true,
      consumable: "drink",
      hydration: 55,
      stackable: true
    },
    stone: {
      name: "stone",
      description: `A smooth, flat stone from the field. Ordinary enough,
but it reminds you that God made even this dusty ground.`,
      takeable: true
    },
    clay_lamp: {
      name: "clay lamp",
      aliases: ["lamp"],
      description: `A small oil lamp made of clay. It flickers with a tiny flame,
giving just enough light to see the walls of the pit.
Even in the darkest place, a small light matters.`,
      takeable: true
    },
    bread_loaf: {
      name: "bread loaf",
      plural: "bread loaves",
      aliases: ["bread"],
      description: `A round loaf of flatbread. Even in hardship, God provides.`,
      takeable: true,
      consumable: "food",
      nourishment: 45,
      stackable: true
    },
    food_bag: {
      name: "bag of food",
      plural: "bags of food",
      aliases: ["food"],
      description: `A cloth bag filled with dried figs, grain, and flatbread —
enough for one good meal. Your mother packed these before you left home.
Carry too many and your feet will grow heavy.`,
      takeable: true,
      consumable: "food",
      nourishment: 40,
      stackable: true
    },
    scroll: {
      name: "scroll",
      description: `A papyrus scroll. On it are Egyptian symbols — hieroglyphs.
You do not yet know this language, but you sense that one day
you will understand things others cannot.`,
      takeable: true
    }
  },

  specials: {
    dothan_fields: {
      "inspect pit": (state) => {
        if (!state.flags.brothers_seen) {
          return { lines: ["You notice an empty cistern in the ground. It looks deep."] };
        }
        if (state.flags.brothers_no_coat) {
          return { lines: ["A deep, empty cistern. Your brothers have not noticed you looking at it."] };
        }
        return { lines: ["A deep, empty cistern."] };
      },
      "reveal": (state) => {
        if (!state.flags.brothers_no_coat) {
          return { lines: ["Your brothers already know who you are."] };
        }
        state.flags.brothers_no_coat = false;
        state.flags.pushed_in_pit = true;
        addNeed("sad", 15);
        return {
          lines: [
            "You step forward into the open.",
            "\"Brothers — it is me. It is Joseph.\"",
            "A moment of silence. Then recognition darkens into anger.",
            "Simeon: \"The dreamer himself! He followed us here!\"",
            "They rush toward you before you can move.",
            "You tumble down into the darkness..."
          ],
          moveToRoom: "the_pit"
        };
      }
    },
    the_pit: {
      "pray": (state) => {
        addNeed("sad", -20);
        addNeed("tired", -5);
        state.flags.pit_prayed = true;
        return { lines: [
          "You cry out to God from the darkness.",
          "Silence... but somehow you feel less alone.",
          "You remember the dreams God gave you. They must mean something."
        ]};
      },
      "wait": (state) => {
        if (!state.flags.pit_waited) {
          state.flags.pit_waited = true;
          return { lines: [
            "Time passes. Then you hear voices above — strangers.",
            "Ishmaelite merchants! Your brother Judah is talking to them.",
            "A rope drops into the pit.",
            "You climb up. Your brothers sell you for twenty pieces of silver.",
            "You are taken to the merchants' camp."
          ], moveToRoom: "merchants_camp" };
        }
        return { lines: ["You wait. God has not forgotten you."] };
      }
    },
    egypt_road: {
      "rest": () => ({ lines: [
        "You slow your steps, hoping to stop.",
        "A guard prods you from behind. \"Keep moving, slave.\"",
        "You have no choice but to walk on.",
      ]})
    }
  },

  hint: (state) => {
    const r = state.room, f = state.flags;
    if (!f.pushed_in_pit && !state.inventory.includes("coat") && !f.brothers_no_coat) {
      return { id: "coat", tiers: [
        "Your father asked you to do something. Read what he said again.",
        "Jacob wants you to take your coat and go find your brothers.",
        "Type: take coat. Then walk north."
      ]};
    }
    if (r === "dothan_fields" && f.brothers_no_coat) {
      return { id: "reveal", tiers: [
        "Your brothers do not know you without your coat.",
        "You could go home for your coat, or tell them who you are.",
        "Type: reveal"
      ]};
    }
    if (!f.pushed_in_pit) {
      return { id: "find", tiers: [
        "Someone on the road saw your brothers. What did he say?",
        "The stranger said: east along the ridge road, then north toward Dothan.",
        "From the crossroads: walk east, walk east, walk north, walk north."
      ]};
    }
    if (r === "the_pit") {
      return { id: "pit", tiers: [
        "You cannot climb out by your own strength.",
        "Joseph trusted God. Talk to God, then be patient.",
        "Type: pray. Then type: wait."
      ]};
    }
    if (["merchants_camp", "desert_road"].includes(r)) {
      return { id: "camp", tiers: [
        "The merchants are going to Egypt. Running away did not work.",
        "The road to Egypt goes west, then south.",
        "Walk west, then walk south."
      ]};
    }
    if (r === "egypt_road") {
      return { id: "road", tiers: [
        "The road is very long. Keep going.",
        "Keep walking south, even when it is hard. Something will happen.",
        "Type walk south again and again."
      ]};
    }
    return null;
  }
});
