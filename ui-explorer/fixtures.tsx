import { useState, type ComponentType, type ReactNode } from 'react';
import { CalendarDays, Package, Plus, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { CompactDataTable } from '@/components/xpot/CompactDataTable';
import { ConfirmDialog } from '@/components/xpot/ConfirmDialog';
import { KpiTile, SectionCard } from '@/components/xpot/DashboardKit';
import { EmptyState, ErrorState } from '@/components/xpot/EmptyState';
import { Field, Input, Select, Textarea } from '@/components/xpot/Field';
import { InlineAlert, type InlineAlertTone } from '@/components/xpot/InlineAlert';
import { ListSkeleton } from '@/components/xpot/ListSkeleton';
import { MiniCalendar } from '@/components/xpot/MiniCalendar';
import { PageHeader } from '@/components/xpot/PageHeader';
import { PieceCard } from '@/components/xpot/PieceCard';
import { Segmented } from '@/components/xpot/Segmented';
import { Stat } from '@/components/xpot/Stat';
import { Pill, type PillTone } from '@/components/xpot/StatusPill';
import { StepBar, StepRail } from '@/components/xpot/StepRail';
import { SwitchRow } from '@/components/xpot/SwitchRow';
import { Tabs } from '@/components/xpot/Tabs';
import { TagProductThumbnail } from '@/components/xpot/TagProductThumbnail';
import { AdminOverview } from '@/pages/admin/AdminOverview';
import PiecesScreen from '@/pages/tags/PiecesScreen';
import { XpotVisits } from '@/pages/xpot/XpotVisits';

function Panel({ children }: { children: ReactNode }) {
  return <main className="relative mx-auto grid max-w-xl gap-4 p-4 sm:p-6">{children}</main>;
}

function Variants<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
}) {
  return (
    <Field label={label}>
      <Select value={value} onChange={(event) => onChange(event.currentTarget.value as T)}
        options={options.map((option) => ({ value: option, label: option.charAt(0).toUpperCase() + option.slice(1) }))} />
    </Field>
  );
}

const buttonVariants = ['default', 'brand', 'money', 'danger', 'secondary', 'outline', 'ghost'] as const;
function ButtonFixture() {
  const [variant, setVariant] = useState<(typeof buttonVariants)[number]>('default');
  const [disabled, setDisabled] = useState(false);
  const [clicks, setClicks] = useState(0);
  return (
    <Panel>
      <div className="flex flex-wrap gap-2">
        <Button variant={variant} disabled={disabled} onClick={() => setClicks((count) => count + 1)}>
          <Plus /> Add visit
        </Button>
        <Button variant="secondary">View history</Button>
        <Button variant="brand" accent="tags">My pieces</Button>
      </div>
      <Variants label="Variant" value={variant} options={buttonVariants} onChange={setVariant} />
      <SwitchRow label="Disabled" checked={disabled} onCheckedChange={setDisabled} />
      <output className="text-sm text-white/60">Clicks: {clicks}</output>
    </Panel>
  );
}

function SwitchFixture() {
  const [enabled, setEnabled] = useState(false);
  return (
    <Panel>
      <label className="flex items-center gap-3">
        <Switch checked={enabled} onCheckedChange={setEnabled} /> Show completed visits
      </label>
      <output className="text-sm text-white/60">{enabled ? 'Visible' : 'Hidden'}</output>
    </Panel>
  );
}

const segments = [
  { id: 'all', label: 'All', count: 12 },
  { id: 'day', label: 'By day' },
] as const;
function SegmentedFixture() {
  const [value, setValue] = useState<'all' | 'day'>('all');
  return <Panel><Segmented ariaLabel="Visit view" items={segments} value={value} onChange={setValue} /></Panel>;
}

const tabs = [
  { id: 'visits', label: 'Visits', icon: CalendarDays },
  { id: 'pieces', label: 'Pieces', icon: Package },
] as const;
function TabsFixture() {
  const [value, setValue] = useState<'visits' | 'pieces'>('visits');
  return (
    <Panel>
      <Tabs ariaLabel="Workspace" tabs={tabs} idPrefix="fixture" value={value} onChange={setValue} />
      <div role="tabpanel" id={`fixture-panel-${value}`} aria-labelledby={`fixture-tab-${value}`}>
        {value === 'visits' ? 'Visit history' : 'Assigned tags'}
      </div>
    </Panel>
  );
}

const tones: readonly PillTone[] = ['green', 'amber', 'red', 'blue', 'sky', 'violet', 'slate', 'muted'];
function PillFixture() {
  const [tone, setTone] = useState<PillTone>('green');
  return <Panel><div><Pill tone={tone} dot bordered>Visit status</Pill></div><Variants label="Tone" value={tone} options={tones} onChange={setTone} /></Panel>;
}

function FieldFixture() {
  const [invalid, setInvalid] = useState(false);
  return (
    <Panel>
      <Field label="Company name" hint="Shown in the visit history." error={invalid ? 'Enter a company name.' : undefined} required>
        <Input defaultValue="North Alder Café" />
      </Field>
      <SwitchRow label="Show validation error" checked={invalid} onCheckedChange={setInvalid} />
    </Panel>
  );
}

function InputFixture() {
  return <Panel><Field label="Company name"><Input defaultValue="North Alder Café" /></Field></Panel>;
}

function TextareaFixture() {
  return <Panel><Field label="Visit note"><Textarea defaultValue="Return next Tuesday to show the new counter sign." /></Field></Panel>;
}

function SelectFixture() {
  return (
    <Panel>
      <Field label="Outcome">
        <Select defaultValue="follow_up" options={[
          { value: 'follow_up', label: 'Follow up' },
          { value: 'completed', label: 'Completed' },
          { value: 'sale_made', label: 'Sale made' },
        ]} />
      </Field>
    </Panel>
  );
}

function KpiTileFixture() {
  const [selected, setSelected] = useState(false);
  return (
    <Panel>
      <div className="grid grid-cols-2 gap-2">
        <KpiTile label="Finished visits" value={11} icon={CalendarDays} onClick={() => setSelected(true)} />
        <KpiTile label="Active reps" value={2} icon={Users} accent="violet" />
      </div>
      {selected && <output className="text-sm text-white/60">Finished visits selected</output>}
    </Panel>
  );
}

function SectionCardFixture() {
  const [expanded, setExpanded] = useState(false);
  return (
    <Panel>
      <SectionCard title="Recent visits" icon={CalendarDays}
        actions={<Button size="sm" variant="ghost" onClick={() => setExpanded((value) => !value)}>{expanded ? 'Hide details' : 'Show details'}</Button>}>
        <Stat label="Finished" value={11} detail={expanded ? 'From 12 visits' : undefined} />
      </SectionCard>
    </Panel>
  );
}

const tableRows = [
  { id: 'cafe', company: 'North Alder Café', outcome: 'Sale made', pieces: 2 },
  { id: 'barber', company: 'Juniper Barber Studio', outcome: 'Follow up', pieces: 0 },
  { id: 'dental', company: 'Maple Row Dental', outcome: 'Completed', pieces: 0 },
];
function CompactDataTableFixture() {
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <Panel>
      <CompactDataTable
        rows={tableRows}
        getRowKey={(row) => row.id}
        selectedKey={selected}
        onRowClick={(row) => setSelected(row.id)}
        columns={[
          { key: 'company', label: 'Company', render: (row) => row.company },
          { key: 'outcome', label: 'Outcome', render: (row) => row.outcome },
          { key: 'pieces', label: 'Pieces', align: 'right', render: (row) => row.pieces },
        ]}
      />
    </Panel>
  );
}

function EmptyStateFixture() {
  const [started, setStarted] = useState(false);
  return (
    <Panel>
      <EmptyState icon={CalendarDays} title={started ? 'New visit selected' : 'No visits yet'} hint="Recorded visits appear here."
        action={<Button size="sm" onClick={() => setStarted(true)}>Start first visit</Button>} />
    </Panel>
  );
}

function ErrorStateFixture() {
  const [attempts, setAttempts] = useState(0);
  return (
    <Panel>
      <ErrorState message="The visits list could not load." onRetry={() => setAttempts((value) => value + 1)} />
      <output className="text-sm text-white/60">Attempts: {attempts}</output>
    </Panel>
  );
}

function ListSkeletonFixture() {
  const [rows, setRows] = useState<3 | 6>(3);
  return (
    <Panel>
      <Segmented ariaLabel="Placeholder rows" value={rows} onChange={setRows} items={[{ id: 3, label: '3 rows' }, { id: 6, label: '6 rows' }]} />
      <ListSkeleton rows={rows} />
    </Panel>
  );
}

const alertTones: readonly InlineAlertTone[] = ['info', 'success', 'warning', 'error'];
function InlineAlertFixture() {
  const [tone, setTone] = useState<InlineAlertTone>('info');
  return <Panel><InlineAlert tone={tone} title="Visit summary">Changes to this visit are ready to review.</InlineAlert><Variants label="Tone" value={tone} options={alertTones} onChange={setTone} /></Panel>;
}

function SwitchRowFixture() {
  const [checked, setChecked] = useState(true);
  return <Panel><SwitchRow label="Require GPS for check-in" hint="Apply the rule to company visits." checked={checked} onCheckedChange={setChecked} /></Panel>;
}

const sampleDay = new Date(2026, 10, 18);
const calendarCounts = new Map([['2026-11-18', 3], ['2026-11-17', 1], ['2026-11-16', 2]]);
function MiniCalendarFixture() {
  const [date, setDate] = useState(sampleDay);
  return (
    <Panel>
      <MiniCalendar value={date} onChange={setDate} counts={calendarCounts} locale="en-US" labels={{ prev: 'Previous month', next: 'Next month' }} />
      <output className="text-sm text-white/60">{date.toLocaleDateString('en-US')}</output>
    </Panel>
  );
}

function ConfirmDialogFixture() {
  const [open, setOpen] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  return (
    <Panel>
      <Button variant="danger" className="w-fit" onClick={() => setOpen(true)}>Remove visit</Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Remove this visit?"
        description="This confirmation applies only to the sample visit."
        confirmLabel="Remove visit"
        tone="danger"
        onConfirm={() => setConfirmed(true)}
      />
      {confirmed && <output className="text-sm text-white/60">Sample visit removed</output>}
    </Panel>
  );
}

function PageHeaderFixture() {
  const [title, setTitle] = useState('Visit history');
  return (
    <Panel>
      <PageHeader title={title} eyebrow="Visits" onBack={() => setTitle('Visit history')}
        actions={<Button size="sm" variant="secondary" onClick={() => setTitle('Visit details')}>Details</Button>} />
    </Panel>
  );
}

const steps = ['Choose model', 'Assign piece', 'Review'];
function StepRailFixture() {
  const [current, setCurrent] = useState(1);
  const progress = `Step ${current + 1} of ${steps.length}`;
  return (
    <Panel>
      <StepRail names={steps} values={['Small stand', 'North Alder Café']} current={current} canVisit={() => true} busy={false} onChange={setCurrent} progress={progress} />
      <StepBar names={steps} current={current} progress={progress} />
      <Button variant="brand" accent="tags" className="w-fit" onClick={() => setCurrent((index) => (index + 1) % steps.length)}>Next step</Button>
    </Panel>
  );
}

function StatFixture() {
  return (
    <Panel>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Pieces" value="12" detail="3 need setup" card />
        <Stat label="Sales" value="$360.00" tone="money" card />
      </div>
    </Panel>
  );
}

function PieceCardFixture() {
  const [selected, setSelected] = useState(false);
  return (
    <Panel>
      <ul className="max-w-xs">
        <PieceCard art={<TagProductThumbnail productType="small_stand" face="google_review" size="lg" />}
          title="Small counter stand" meta="XP-DEMO-01" badge={<Pill tone="green">Live</Pill>}
          onOpen={() => setSelected(true)} />
      </ul>
      {selected && <output className="text-sm text-white/60">Piece XP-DEMO-01 selected</output>}
    </Panel>
  );
}

function VisitsScenario() {
  return (
    <main className="relative mx-auto w-full max-w-7xl p-4 sm:p-6">
      <PageHeader title="Visit history" eyebrow="Visits" accent="visits" safeArea={false} />
      <XpotVisits />
    </main>
  );
}

function TagsScenario() {
  return <main className="relative mx-auto w-full max-w-7xl p-4 sm:p-6"><PiecesScreen /></main>;
}

function AdminScenario() {
  return (
    <main className="relative mx-auto w-full max-w-7xl p-4 sm:p-6">
      <PageHeader title="Team overview" eyebrow="Manage" safeArea={false} />
      <AdminOverview />
    </main>
  );
}

export const componentFixtures: Record<string, ComponentType> = {
  Button: ButtonFixture,
  Switch: SwitchFixture,
  Segmented: SegmentedFixture,
  Tabs: TabsFixture,
  Pill: PillFixture,
  Field: FieldFixture,
  Input: InputFixture,
  Textarea: TextareaFixture,
  Select: SelectFixture,
  KpiTile: KpiTileFixture,
  SectionCard: SectionCardFixture,
  CompactDataTable: CompactDataTableFixture,
  EmptyState: EmptyStateFixture,
  ErrorState: ErrorStateFixture,
  ListSkeleton: ListSkeletonFixture,
  InlineAlert: InlineAlertFixture,
  SwitchRow: SwitchRowFixture,
  MiniCalendar: MiniCalendarFixture,
  ConfirmDialog: ConfirmDialogFixture,
  PageHeader: PageHeaderFixture,
  StepRail: StepRailFixture,
  Stat: StatFixture,
  PieceCard: PieceCardFixture,
};

export const screenFixtures: Record<string, ComponentType> = {
  visits: VisitsScenario,
  'visits-empty': VisitsScenario,
  'visits-loading': VisitsScenario,
  'tags-pieces': TagsScenario,
  'tags-pieces-empty': TagsScenario,
  'tags-pieces-loading': TagsScenario,
  'admin-overview': AdminScenario,
  'admin-overview-empty': AdminScenario,
  'admin-overview-loading': AdminScenario,
};
