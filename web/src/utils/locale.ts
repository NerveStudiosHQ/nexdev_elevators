// Tiny dependency-free locale store for the NUI.
//
// The Lua client delivers the active `ui` locale subtree (from
// locales/<Config.Locale>.json) inside the `init` callback reply and inside
// every `openElevator` / `openAdmin` payload. `setLocale` stores it and `t`
// resolves dot-separated keys against it, falling back to the embedded
// English defaults below, then to the key itself — nothing ever renders
// as undefined.
//
// `t` supports positional %s / %d placeholders: t('admin.editing', name).

export type LocaleTree = { [key: string]: string | LocaleTree };

// English defaults — mirrors the `ui` object in locales/en.json.
const EN_DEFAULTS: LocaleTree = {
  elevator: {
    floor_singular: 'Floor',
    floor_plural: 'Floors',
    close: 'Close (Esc)',
    in_transit: 'In Transit',
    current_floor: 'Current Floor',
    you_are_here: 'You are here',
    restricted: 'Restricted',
    available: 'Available',
    here: 'Here',
    moving_to: 'Moving to %s',
  },
  admin: {
    title: 'Elevator Manager',
    subtitle: 'Admin Control',
    close: 'Close (Esc)',
    back: 'Back (Esc)',
    elevators: 'Elevators',
    empty_list: 'No elevators yet.',
    empty_list_hint: 'Create one to get started.',
    floor_singular: 'floor',
    floor_plural: 'floors',
    new_elevator: 'New Elevator',
    create_title: 'Create Elevator',
    edit_title: 'Edit Elevator',
    create_subtitle: 'Define a new elevator and its floors',
    editing: 'Editing %s',
    name_label: 'Elevator Name',
    name_placeholder: 'e.g. Los Santos Tower',
    min_grade: 'Min Grade',
    job_label: 'Job Restriction',
    job_optional: '(optional — leave blank for public)',
    job_placeholder: 'e.g. police',
    floors_label: 'Floors',
    add_position: 'Add Position',
    no_floors: 'No floors yet',
    no_floors_hint: 'Click “Add Position”, walk to the spot & press E',
    new_floor_name: 'Floor %s',
    floor_name_placeholder: 'Floor name',
    floor_job_placeholder: 'Floor job (optional)',
    grade_placeholder: 'Gr.',
    teleport_here: 'Teleport here',
    remove_floor: 'Remove floor',
    name_required: 'Enter a name to save this elevator.',
    cancel: 'Cancel',
    save_changes: 'Save Changes',
    grade_plus: 'grade %s+',
    public_access: 'Public access',
    teleport: 'Teleport',
    teleport_to_elevator: 'Teleport to this elevator',
    teleport_to_floor: 'Teleport to this floor',
    edit: 'Edit',
    delete: 'Delete',
    delete_confirm: 'Delete “%s”?',
    confirm: 'Confirm',
    stat_floors: 'Floors',
    stat_restricted: 'Restricted',
    stat_access: 'Access',
    public: 'Public',
    floors_destinations: 'Floors & Destinations',
    select_title: 'Select an elevator',
    select_hint_1: 'Pick one from the list to manage its floors and teleport,',
    select_hint_2: 'or create a new elevator from scratch.',
  },
};

let active: LocaleTree | null = null;

export function setLocale(tree?: unknown): void {
  if (tree && typeof tree === 'object' && !Array.isArray(tree)) {
    active = tree as LocaleTree;
  }
}

function lookup(tree: LocaleTree | null, key: string): string | undefined {
  if (!tree) return undefined;
  let node: string | LocaleTree | undefined = tree;
  for (const part of key.split('.')) {
    if (typeof node !== 'object' || node === null) return undefined;
    node = node[part];
  }
  return typeof node === 'string' ? node : undefined;
}

export function t(key: string, ...args: Array<string | number>): string {
  let val = lookup(active, key) ?? lookup(EN_DEFAULTS, key);
  if (val === undefined) return key;
  if (args.length) {
    let i = 0;
    val = val.replace(/%[sd]/g, (m) => (i < args.length ? String(args[i++]) : m));
  }
  return val;
}
