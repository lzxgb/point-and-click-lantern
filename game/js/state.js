// Game state and NPC memory tracking for "The Last Lantern of Foghill".

export function createInitialState() {
  return {
    // Story & puzzle progression
    talkedToGranny: false,
    grannyTalkCount: 0,
    mailboxSearched: false,
    gramophonePlaying: false,
    gramophonePlayedOnce: false,
    catMoved: false,
    canisterTaken: false,
    cabinetUnlocked: false,
    matchesTaken: false,
    lanternOiled: false,
    lanternLit: false,
    endingReached: false,

    // NPC memory flags (Granny Wen remembers what Pip explored & did)
    inspectedCatEarly: false,
    inspectedCabinetEarly: false,
    inspectedLanternEarly: false,
    triedMatchBeforeOil: false,

    // Ending lighting cascade animation (0..1)
    endingProgress: 0,
    lanternGlow: 0,

    // Inventory & selection
    inventory: [],
    selectedItemId: null,

    // UI toggles
    highlightHotspots: false,
    muted: false,
    endingUiHidden: false,
  };
}

export function getObjectiveHint(state) {
  if (state.endingReached) {
    return 'Foghill shines again — Lantern lit!';
  }
  if (!state.talkedToGranny) {
    return 'Speak with Granny Wen at the teahouse door';
  }
  if (!state.canisterTaken) {
    if (!state.gramophonePlayedOnce) {
      return 'Find Moonlight Oil (check the windowsill & mailbox)';
    }
    return 'Grab the Tea Canister from the windowsill';
  }
  if (!state.matchesTaken) {
    if (!state.mailboxSearched) {
      return 'Search the Old Mailbox for a key';
    }
    return 'Unlock the Side Cabinet with the Brass Key';
  }
  if (!state.lanternOiled) {
    return 'Pour the Tea Canister (Moonlight Oil) into the Eave Lantern';
  }
  if (!state.lanternLit) {
    return 'Light the oiled Eave Lantern with Storm Matches';
  }
  return 'Lantern restored!';
}

export function buildEndingDialogue(state) {
  const lines = [
    {
      speaker: 'Granny Wen',
      text: 'Look at that golden flame! Every cottage down the Foghill ridge is answering your lantern!',
    },
  ];

  // NPC memory: Granny Wen recalls Pip's specific actions
  if (state.gramophonePlayedOnce && state.inspectedCatEarly) {
    lines.push({
      speaker: 'Granny Wen',
      text: 'I saw how gently you coaxed stubborn old Mochi off the sill—he is still humming along to that gramophone waltz!',
    });
  } else if (state.gramophonePlayedOnce) {
    lines.push({
      speaker: 'Granny Wen',
      text: 'Even Mochi is still humming along to that gramophone tune you played!',
    });
  }

  if (state.triedMatchBeforeOil) {
    lines.push({
      speaker: 'Granny Wen',
      text: 'And good thing you remembered the Moonlight Oil before wasting another match on the damp wick!',
    });
  } else if (state.inspectedLanternEarly) {
    lines.push({
      speaker: 'Granny Wen',
      text: 'You checked that cold lantern right away and tracked down every piece needed to bring it back.',
    });
  }

  lines.push({
    speaker: 'Pip',
    text: 'The boats on Mistwater Lake will see Foghill from miles away tonight, Granny Wen.',
  });

  return lines;
}
