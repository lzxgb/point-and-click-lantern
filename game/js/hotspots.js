// Interactive scene hotspots, walk targets, and story-driven puzzle handlers.

import { sound } from './audio.js';
import { ITEM_CATALOG } from './inventory.js';
import { buildEndingDialogue } from './state.js';

export function createHotspots(ctx) {
  const { state, dialogue, inventory, onWin } = ctx;

  const spots = [
    {
      id: 'mailbox',
      label: 'Old Mailbox',
      rect: { x: 88, y: 468, w: 98, h: 205 },
      walkX: 205,
      isVisible: () => true,
      getHoverText: (selected) => {
        if (selected) return `Use ${selected.name} on Old Mailbox`;
        return state.mailboxSearched ? 'Old Mailbox (Empty)' : 'Old Mailbox';
      },
      interact: (selectedId) => {
        if (selectedId) {
          dialogue.say({
            speaker: 'Pip',
            text: `Postman Chen's clock-post has no use for my ${ITEM_CATALOG[selectedId].name}.`,
          });
          inventory.clearSelection();
          return;
        }
        if (!state.mailboxSearched) {
          state.mailboxSearched = true;
          sound.playPickup();
          inventory.add('brass_key');
          dialogue.say([
            {
              speaker: 'Pip',
              text: 'Aha! Tucked behind a dry bundle of letters is a small Brass Key!',
            },
            {
              speaker: 'Granny Wen',
              text: 'Bless Postman Chen—that opens the supply cabinet right beside my porch!',
            },
          ]);
        } else {
          sound.playClick();
          dialogue.say({
            speaker: 'Pip',
            text: 'The little brass clock hands are frozen at midnight, right when the storm rolled in.',
          });
        }
      },
    },
    {
      id: 'lantern',
      label: 'Eave Lantern',
      rect: { x: 342, y: 264, w: 96, h: 126 },
      walkX: 392,
      isVisible: () => true,
      getHoverText: (selected) => {
        if (selected) return `Use ${selected.name} on Eave Lantern`;
        if (state.lanternLit) return 'Foghill Eave Lantern (Lit)';
        if (state.lanternOiled) return 'Eave Lantern (Oiled — Needs Spark)';
        return 'Eave Lantern (Unlit)';
      },
      interact: (selectedId) => {
        if (state.lanternLit) {
          sound.playClick();
          dialogue.say({
            speaker: 'Pip',
            text: 'Warm golden light pours from the glass panes, guiding the mountain boats home.',
          });
          inventory.clearSelection();
          return;
        }

        if (selectedId === 'tea_canister') {
          state.lanternOiled = true;
          sound.playOilPour();
          inventory.remove('tea_canister');
          dialogue.say([
            {
              speaker: 'Pip',
              text: 'I pour the shimmering Moonlight Oil into the lantern basin—the wick drinks it right up!',
            },
            {
              speaker: 'Pip',
              text: 'Now it just needs a dry match to catch a flame.',
            },
          ]);
          return;
        }

        if (selectedId === 'storm_matches') {
          if (!state.lanternOiled) {
            state.triedMatchBeforeOil = true;
            sound.playClick();
            dialogue.say({
              speaker: 'Pip',
              text: 'No use striking a match on a bone-dry wick! It needs Moonlight Oil first.',
            });
            inventory.clearSelection();
            return;
          }
          // Victory! Light the lantern!
          state.lanternLit = true;
          state.endingReached = true;
          inventory.remove('storm_matches');
          sound.playLanternBloom();
          dialogue.say(buildEndingDialogue(state), () => {
            if (onWin) onWin();
          });
          return;
        }

        if (selectedId) {
          sound.playClick();
          dialogue.say({
            speaker: 'Pip',
            text: `The ${ITEM_CATALOG[selectedId].name} won't relight an iron street lantern.`,
          });
          inventory.clearSelection();
          return;
        }

        state.inspectedLanternEarly = true;
        sound.playClick();
        if (state.lanternOiled) {
          dialogue.say({
            speaker: 'Pip',
            text: 'The basin is brimming with Moonlight Oil. Time to use Storm Matches on it!',
          });
        } else {
          dialogue.say({
            speaker: 'Pip',
            text: 'Foghill’s great eave lantern is cold and dry. I need Moonlight Oil first, then dry matches.',
          });
        }
      },
    },
    {
      id: 'granny',
      label: 'Granny Wen',
      rect: { x: 492, y: 425, w: 112, h: 232 },
      walkX: 465,
      isVisible: () => true,
      getHoverText: (selected) =>
        selected ? `Show ${selected.name} to Granny Wen` : 'Granny Wen',
      interact: (selectedId) => {
        sound.playClick();
        if (selectedId) {
          const item = ITEM_CATALOG[selectedId];
          if (selectedId === 'brass_key') {
            dialogue.say({
              speaker: 'Granny Wen',
              text: 'That Brass Key fits the little supply cabinet mounted just to my right!',
            });
          } else if (selectedId === 'tea_canister') {
            dialogue.say({
              speaker: 'Granny Wen',
              text: 'You found my Moonlight Oil! Pour it straight into the cold Eave Lantern overhead.',
            });
          } else if (selectedId === 'storm_matches') {
            dialogue.say({
              speaker: 'Granny Wen',
              text: state.lanternOiled
                ? 'The wick is oiled and ready—strike a match on that Eave Lantern, Pip!'
                : 'Keep those Storm Matches safe until the lantern has Moonlight Oil in its basin.',
            });
          } else {
            dialogue.say({
              speaker: 'Granny Wen',
              text: `Keep hold of that ${item.name}, dear.`,
            });
          }
          inventory.clearSelection();
          return;
        }

        state.grannyTalkCount += 1;
        if (state.endingReached) {
          dialogue.say(buildEndingDialogue(state));
          return;
        }

        if (!state.talkedToGranny) {
          state.talkedToGranny = true;
          dialogue.say([
            {
              speaker: 'Granny Wen',
              text: 'Thank goodness you climbed up through the mist, Pip! The gale blew out Foghill’s last lantern.',
            },
            {
              speaker: 'Granny Wen',
              text: 'My Moonlight Oil is in the jade tea canister on the sill, and dry matches sit locked in the side cabinet—check the old mailbox for its key.',
            },
          ]);
          return;
        }

        // Dynamic NPC memory dialogue based on what Pip has done so far
        if (state.lanternOiled && !state.lanternLit) {
          dialogue.say({
            speaker: 'Granny Wen',
            text: state.matchesTaken
              ? 'You’ve oiled the lantern and have the Storm Matches! Touch a flame to the Eave Lantern!'
              : 'Lovely—the lantern is oiled! Now unlock my side cabinet with the mailbox key to grab dry matches.',
          });
        } else if (state.canisterTaken && !state.matchesTaken) {
          dialogue.say({
            speaker: 'Granny Wen',
            text: state.gramophonePlayedOnce
              ? 'Haha, Mochi is still bobbing to your tune! Now grab the matches from the side cabinet—the key is in the mailbox.'
              : 'You’ve got the Moonlight Oil! Check the side cabinet next for dry matches.',
          });
        } else if (state.gramophonePlayedOnce && !state.canisterTaken) {
          dialogue.say({
            speaker: 'Granny Wen',
            text: 'Look at Mochi dancing by the steps! Quick, take the Tea Canister from the empty sill.',
          });
        } else if (state.inspectedCatEarly) {
          dialogue.say({
            speaker: 'Granny Wen',
            text: 'Still guarded by Mochi? Try spinning the brass gramophone in the right window—he never resists a lively tune.',
          });
        } else {
          dialogue.say({
            speaker: 'Granny Wen',
            text: 'Start with the old clock-post mailbox for the cabinet key, and see if the shop window gramophone can charm Mochi off the sill.',
          });
        }
      },
    },
    {
      id: 'cabinet',
      label: 'Side Cabinet',
      rect: { x: 670, y: 492, w: 92, h: 126 },
      walkX: 670,
      isVisible: () => true,
      getHoverText: (selected) => {
        if (selected) return `Use ${selected.name} on Side Cabinet`;
        if (state.matchesTaken) return 'Side Cabinet (Unlocked)';
        if (state.cabinetUnlocked) return 'Side Cabinet (Open)';
        return 'Side Cabinet (Locked)';
      },
      interact: (selectedId) => {
        if (state.matchesTaken) {
          sound.playClick();
          dialogue.say({
            speaker: 'Pip',
            text: 'Only neatly stacked teacups and dry cedar shavings left inside.',
          });
          inventory.clearSelection();
          return;
        }

        if (selectedId === 'brass_key') {
          state.cabinetUnlocked = true;
          state.matchesTaken = true;
          inventory.remove('brass_key');
          inventory.add('storm_matches');
          sound.playUnlock();
          dialogue.say([
            {
              speaker: 'Pip',
              text: 'Click! The Brass Key turns smoothly. Inside sits a dry box of Storm Matches!',
            },
            {
              speaker: 'Granny Wen',
              text: 'Those wax-tipped matches light even in mountain fog.',
            },
          ]);
          return;
        }

        if (selectedId) {
          sound.playClick();
          dialogue.say({
            speaker: 'Pip',
            text: `The ${ITEM_CATALOG[selectedId].name} won't fit a brass keyhole.`,
          });
          inventory.clearSelection();
          return;
        }

        state.inspectedCabinetEarly = true;
        sound.playClick();
        dialogue.say({
          speaker: 'Pip',
          text: state.mailboxSearched
            ? 'Locked with a small brass padlock. Let me select my Brass Key from the bottom strip and use it here!'
            : 'Locked tight with a brass padlock. Granny Wen said the key is in the old mailbox.',
        });
      },
    },
    {
      id: 'cat',
      label: 'Mochi the Cat',
      rect: { x: 832, y: 446, w: 72, h: 98 },
      walkX: 845,
      isVisible: () => !state.catMoved,
      getHoverText: (selected) =>
        selected ? `Offer ${selected.name} to Mochi` : 'Mochi the Cat (Guarding Tin)',
      interact: (selectedId) => {
        sound.playCatMeow();
        state.inspectedCatEarly = true;
        if (selectedId) {
          dialogue.say({
            speaker: 'Pip',
            text: `Mochi sniffs the ${ITEM_CATALOG[selectedId].name}, flicks his tail, and stays curled tight over the tea canister.`,
          });
          inventory.clearSelection();
          return;
        }
        dialogue.say([
          {
            speaker: 'Pip',
            text: 'Easy, kitty... Mochi won’t budge an inch from that warm spot beside the Tea Canister!',
          },
          {
            speaker: 'Granny Wen',
            text: 'Don’t tug his tail! Play a tune on the brass gramophone in the right window—he’ll come running.',
          },
        ]);
      },
    },
    {
      id: 'cat_porch',
      label: 'Mochi (Humming)',
      rect: { x: 760, y: 582, w: 68, h: 74 },
      walkX: 785,
      isVisible: () => state.catMoved,
      getHoverText: () => 'Mochi the Cat (Happy)',
      interact: () => {
        sound.playCatPurr();
        dialogue.say({
          speaker: 'Pip',
          text: state.endingReached
            ? 'Mochi purrs in the warm golden lantern light, whiskers twitching to the remembered waltz.'
            : 'Mochi sways happily to the gramophone melody, completely forgetting the windowsill!',
        });
      },
    },
    {
      id: 'canister',
      label: 'Tea Canister',
      rect: { x: 888, y: 462, w: 54, h: 76 },
      walkX: 880,
      isVisible: () => state.catMoved && !state.canisterTaken,
      getHoverText: (selected) =>
        selected ? `Use ${selected.name} on Tea Canister` : 'Tea Canister',
      interact: (selectedId) => {
        if (selectedId) {
          inventory.clearSelection();
        }
        state.canisterTaken = true;
        sound.playPickup();
        inventory.add('tea_canister');
        dialogue.say([
          {
            speaker: 'Pip',
            text: 'Got the jade Tea Canister! Wait—inside isn’t tea leaves, it’s pale golden Moonlight Oil!',
          },
          {
            speaker: 'Granny Wen',
            text: 'My clever hiding spot! Now pour it into the Eave Lantern hanging from the roof.',
          },
        ]);
      },
    },
    {
      id: 'gramophone',
      label: 'Brass Gramophone',
      rect: { x: 992, y: 405, w: 118, h: 146 },
      walkX: 995,
      isVisible: () => true,
      getHoverText: (selected) => {
        if (selected) return `Use ${selected.name} on Gramophone`;
        return state.gramophonePlaying ? 'Brass Gramophone (Playing)' : 'Brass Gramophone';
      },
      interact: (selectedId) => {
        if (selectedId) {
          sound.playClick();
          dialogue.say({
            speaker: 'Pip',
            text: `Better not drop my ${ITEM_CATALOG[selectedId].name} into the brass horn.`,
          });
          inventory.clearSelection();
          return;
        }

        state.gramophonePlaying = true;
        state.gramophonePlayedOnce = true;
        const firstTimeMovingCat = !state.catMoved;
        state.catMoved = true;

        sound.playGramophone(() => {
          state.gramophonePlaying = false;
        });

        if (firstTimeMovingCat) {
          sound.playCatPurr();
          dialogue.say([
            {
              speaker: 'Pip',
              text: 'A warm mountain waltz drifts out of the brass horn!',
            },
            {
              speaker: 'Granny Wen',
              text: 'Haha! Look at Mochi leap down to the steps—the Tea Canister on the sill is all yours now!',
            },
          ]);
        } else {
          dialogue.say({
            speaker: 'Granny Wen',
            text: 'That cheerful tune makes even a misty night feel cozy.',
          });
        }
      },
    },
  ];

  return spots;
}

export function findHotspotAt(hotspots, x, y) {
  for (let i = hotspots.length - 1; i >= 0; i -= 1) {
    const spot = hotspots[i];
    if (!spot.isVisible()) continue;
    const r = spot.rect;
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return spot;
    }
  }
  return null;
}
