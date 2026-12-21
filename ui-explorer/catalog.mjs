export const tokenFile = 'client/src/index.css';

const scenarioGroups = [
  ['visits', 'Visits history', 'Visits', 'xpot/XpotVisits.tsx'],
  ['tags-pieces', 'My pieces', 'Tags', 'tags/PiecesScreen.tsx'],
  ['admin-overview', 'Team overview', 'Admin', 'admin/AdminOverview.tsx'],
];

export const scenarios = scenarioGroups.flatMap(([id, name, group, page]) =>
  [
    [id, name],
    [id + '-empty', name + ' — empty'],
    [id + '-loading', name + ' — loading'],
  ].map(([scenario, label]) => ({
    id: scenario,
    scenario,
    name: label,
    group,
    file: 'client/src/pages/' + page,
    kind: 'screen',
    fixture: true,
  })),
);

export const componentFixtures = new Map([
  ['ui/button.tsx', ['Button']],
  ['ui/switch.tsx', ['Switch']],
  ['xpot/CompactDataTable.tsx', ['CompactDataTable']],
  ['xpot/ConfirmDialog.tsx', ['ConfirmDialog']],
  ['xpot/DashboardKit.tsx', ['KpiTile', 'SectionCard']],
  ['xpot/EmptyState.tsx', ['EmptyState', 'ErrorState']],
  ['xpot/Field.tsx', ['Field', 'Input', 'Textarea', 'Select']],
  ['xpot/InlineAlert.tsx', ['InlineAlert']],
  ['xpot/ListSkeleton.tsx', ['ListSkeleton']],
  ['xpot/MiniCalendar.tsx', ['MiniCalendar']],
  ['xpot/PageHeader.tsx', ['PageHeader']],
  ['xpot/PieceCard.tsx', ['PieceCard']],
  ['xpot/Segmented.tsx', ['Segmented']],
  ['xpot/Stat.tsx', ['Stat']],
  ['xpot/StatusPill.tsx', ['Pill']],
  ['xpot/StepRail.tsx', ['StepRail']],
  ['xpot/SwitchRow.tsx', ['SwitchRow']],
  ['xpot/Tabs.tsx', ['Tabs']],
].map(([file, names]) => ['client/src/components/' + file, new Set(names)]));
