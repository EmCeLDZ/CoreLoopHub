'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  GAME_ROLES,
  ROLE_SHORT_LABELS,
  type GameRole,
  type Team,
  type UserProfile,
} from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';

interface TeamsBoardProps {
  onInspectUser: (user: UserProfile) => void;
}

export function TeamsBoard({ onInspectUser }: TeamsBoardProps) {
  const { user, isPmOrAdmin } = useAuth();
  const { users, projects, teams, saveTeam, editTeam, removeTeam } = useData();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [deletingTeam, setDeletingTeam] = useState<Team | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState('');
  const [neededRoles, setNeededRoles] = useState<GameRole[]>([
    'Programowanie — Unreal Engine (Blueprints / C++)',
    'Grafika 3D / Modele / Tekstury',
    'Game Design / Level Design',
  ]);
  const [saving, setSaving] = useState(false);

  // Stan formularza dopisywania osoby per zespół
  const [assignUserByTeam, setAssignUserByTeam] = useState<Record<string, string>>({});
  const [assignRoleByTeam, setAssignRoleByTeam] = useState<Record<string, GameRole>>({});
  const [assignNoteByTeam, setAssignNoteByTeam] = useState<Record<string, string>>({});

  const userMap = useMemo(() => new Map(users.map((u) => [u.uid, u])), [users]);
  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const openCreateModal = () => {
    setEditingTeam(null);
    setName('');
    setDescription('');
    setProjectId('');
    setNeededRoles([
      'Programowanie — Unreal Engine (Blueprints / C++)',
      'Grafika 3D / Modele / Tekstury',
      'Game Design / Level Design',
    ]);
    setModalOpen(true);
  };

  const openEditModal = (team: Team) => {
    setEditingTeam(team);
    setName(team.name);
    setDescription(team.description);
    setProjectId(team.projectId ?? '');
    setNeededRoles(team.neededRoles);
    setModalOpen(true);
  };

  const toggleRole = (role: GameRole) => {
    setNeededRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const handleSaveTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !name.trim() || neededRoles.length === 0) return;

    setSaving(true);
    const nowIso = new Date().toISOString();
    const ok = await saveTeam({
      id: editingTeam?.id ?? `team-${Date.now().toString(36)}`,
      name: name.trim(),
      description: description.trim(),
      ...(projectId ? { projectId } : {}),
      neededRoles,
      members: editingTeam?.members ?? [],
      createdBy: editingTeam?.createdBy ?? user.uid,
      createdAt: editingTeam?.createdAt ?? nowIso,
      updatedAt: nowIso,
    });
    setSaving(false);
    if (ok) {
      setModalOpen(false);
      setEditingTeam(null);
    }
  };

  const handleAddMember = async (team: Team) => {
    const selectedUid = assignUserByTeam[team.id] ?? '';
    if (!selectedUid) return;
    const person = userMap.get(selectedUid);
    if (!person) return;

    const chosenRole = assignRoleByTeam[team.id] ?? person.primaryRole;
    const note = (assignNoteByTeam[team.id] ?? '').trim().slice(0, 140);
    const nowIso = new Date().toISOString();

    const exists = team.members.some((m) => m.userId === selectedUid);
    const nextMembers = exists
      ? team.members.map((m) =>
          m.userId === selectedUid ? { ...m, role: chosenRole, note, addedAt: nowIso } : m
        )
      : [...team.members, { userId: selectedUid, role: chosenRole, note, addedAt: nowIso }];

    const ok = await editTeam(team.id, { members: nextMembers });
    if (ok) {
      setAssignUserByTeam((prev) => ({ ...prev, [team.id]: '' }));
      setAssignNoteByTeam((prev) => ({ ...prev, [team.id]: '' }));
    }
  };

  const handleRemoveMember = async (team: Team, uid: string) => {
    const nextMembers = team.members.filter((m) => m.userId !== uid);
    await editTeam(team.id, { members: nextMembers });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Zespoły robocze (Teamy)</h2>
          <p className="text-xs text-slate-400">
            Twórz podzespoły pod konkretne obszary lub projekty, dopisuj twórców i kontroluj braki
            w rolach na żywo.
          </p>
        </div>

        {isPmOrAdmin && (
          <Button variant="primary" size="sm" onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            Utwórz zespół
          </Button>
        )}
      </div>

      {teams.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Brak utworzonych zespołów"
          description="Admin i moderatorzy mogą tutaj budować składy (np. Core Gameplay, Art 3D, Audio & Klimat), dopisywać ludzi i od razu widzieć brakujące role."
          action={
            isPmOrAdmin ? (
              <Button variant="primary" size="sm" onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                Utwórz pierwszy zespół
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {teams.map((team) => {
            const linkedProject = team.projectId ? projectMap.get(team.projectId) : undefined;
            const filledRolesSet = new Set(team.members.map((m) => m.role));
            const missingRoles = team.neededRoles.filter((r) => !filledRolesSet.has(r));
            const selectedUid = assignUserByTeam[team.id] ?? '';
            const selectedUser = selectedUid ? userMap.get(selectedUid) : undefined;
            const selectedRole =
              assignRoleByTeam[team.id] ??
              selectedUser?.primaryRole ??
              team.neededRoles[0] ??
              GAME_ROLES[0];

            return (
              <Card key={team.id} className="flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-white">{team.name}</h3>
                      {linkedProject && (
                        <Badge variant="sky" mono>
                          {linkedProject.title}
                        </Badge>
                      )}
                      {missingRoles.length === 0 ? (
                        <Badge variant="emerald" mono>
                          <CheckCircle2 className="h-3 w-3" />
                          Komplet ról
                        </Badge>
                      ) : (
                        <Badge variant="red" mono>
                          Brakuje: {missingRoles.length}
                        </Badge>
                      )}
                    </div>
                    {team.description && (
                      <p className="text-xs text-slate-400 leading-relaxed">{team.description}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Badge variant="slate" mono>
                      {team.members.length} os.
                    </Badge>
                    {isPmOrAdmin && (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditModal(team)}
                          title="Edytuj zespół"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeletingTeam(team)}
                          className="text-slate-500 hover:text-red-400"
                          title="Usuń zespół"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {/* Kluczowe role — taki sam wzór jak na kartach projektów */}
                <div>
                  <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Kluczowe role (zielony = obsadzona, czerwony = brak):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {team.neededRoles.map((role) => {
                      const covered = filledRolesSet.has(role);
                      return (
                        <Badge key={role} variant={covered ? 'emerald' : 'red'} mono>
                          {ROLE_SHORT_LABELS[role] ?? role}
                        </Badge>
                      );
                    })}
                  </div>
                </div>

                {/* Skład zespołu */}
                <div className="space-y-2">
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Skład zespołu ({team.members.length})
                  </span>
                  {team.members.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-slate-800 bg-[#0b0e14] px-3 py-3 text-xs text-slate-500">
                      Ten zespół nie ma jeszcze przypisanych osób.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {team.members.map((slot) => {
                        const person = userMap.get(slot.userId);
                        if (!person) return null;
                        return (
                          <div
                            key={`${team.id}-${slot.userId}`}
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0b0e14] px-3 py-2"
                          >
                            <button
                              type="button"
                              onClick={() => onInspectUser(person)}
                              className="flex min-w-0 items-center gap-2.5 text-left hover:opacity-90"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={person.avatarUrl}
                                alt={person.displayName}
                                className="h-7 w-7 rounded object-cover"
                              />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="truncate text-xs font-semibold text-white">
                                    {person.displayName}
                                  </span>
                                  <Badge variant="sky" mono>
                                    {ROLE_SHORT_LABELS[slot.role] ?? slot.role}
                                  </Badge>
                                </div>
                                {slot.note && (
                                  <p className="truncate text-[11px] text-slate-400">
                                    {slot.note}
                                  </p>
                                )}
                              </div>
                            </button>

                            {isPmOrAdmin && (
                              <button
                                type="button"
                                onClick={() => void handleRemoveMember(team, slot.userId)}
                                className="shrink-0 rounded-md p-1 text-slate-500 transition-colors hover:bg-slate-800 hover:text-red-400"
                                title="Usuń osobę z zespołu"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Panel dopisywania osób dla Admina / Moderatora */}
                {isPmOrAdmin && (
                  <div className="mt-auto space-y-2 rounded-xl border border-slate-800 bg-[#0b0e14]/80 p-3">
                    <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                      <UserPlus className="h-3 w-3 text-sky-400" />
                      Dopisz osobę do zespołu
                    </span>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <select
                        value={selectedUid}
                        onChange={(e) => {
                          const uid = e.target.value;
                          setAssignUserByTeam((prev) => ({ ...prev, [team.id]: uid }));
                          const target = userMap.get(uid);
                          if (target) {
                            setAssignRoleByTeam((prev) => ({
                              ...prev,
                              [team.id]: target.primaryRole,
                            }));
                          }
                        }}
                        className="rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
                      >
                        <option value="">Wybierz twórcę...</option>
                        {users.map((u) => (
                          <option key={u.uid} value={u.uid}>
                            {u.displayName} ({ROLE_SHORT_LABELS[u.primaryRole] ?? u.primaryRole})
                          </option>
                        ))}
                      </select>

                      <select
                        value={selectedRole}
                        onChange={(e) =>
                          setAssignRoleByTeam((prev) => ({
                            ...prev,
                            [team.id]: e.target.value as GameRole,
                          }))
                        }
                        className="rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
                      >
                        {GAME_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_SHORT_LABELS[r] ?? r}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={140}
                        value={assignNoteByTeam[team.id] ?? ''}
                        onChange={(e) =>
                          setAssignNoteByTeam((prev) => ({ ...prev, [team.id]: e.target.value }))
                        }
                        placeholder="Opcjonalna notatka (np. główny cel)"
                        className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-[#111622] px-2.5 py-1.5 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
                      />
                      <Button
                        size="sm"
                        variant="primary"
                        disabled={!selectedUid}
                        onClick={() => void handleAddMember(team)}
                      >
                        Dopisz
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal Kreatora Zespołu */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        closeOnBackdrop={false}
        title={editingTeam ? 'Edytuj zespół' : 'Utwórz nowy zespół'}
        subtitle="Zdefiniuj nazwę, opcjonalny projekt oraz wymagane role, aby od razu widzieć braki."
        maxWidth="xl"
      >
        <form onSubmit={handleSaveTeam} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Nazwa zespołu *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="np. Core Gameplay Squad"
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-[var(--cl-accent)] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Powiązany projekt (opcjonalnie)
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-xs text-white focus:border-[var(--cl-accent)] focus:outline-none"
              >
                <option value="">Brak / Zespół niezależny</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Opis celu / obszaru prac
            </label>
            <textarea
              rows={3}
              maxLength={600}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Czym zajmuje się ten zespół?"
              className="w-full rounded-lg border border-slate-700 bg-[#0b0e14] px-3 py-2 text-sm text-white focus:border-[var(--cl-accent)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-slate-300">
              Wymagane role w zespole * (wybrano: {neededRoles.length})
            </label>
            <div className="flex flex-wrap gap-1.5">
              {GAME_ROLES.map((role) => {
                const active = neededRoles.includes(role);
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => toggleRole(role)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] transition-colors ${
                      active
                        ? 'border-[var(--cl-accent)] bg-[rgb(var(--cl-accent-rgb)/0.16)] text-white'
                        : 'border-slate-800 bg-[#0b0e14] text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {ROLE_SHORT_LABELS[role] ?? role}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Anuluj
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={saving || !name.trim() || neededRoles.length === 0}
            >
              {saving ? 'Zapisywanie...' : editingTeam ? 'Zapisz zmiany' : 'Utwórz zespół'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deletingTeam)}
        title="Usunąć zespół?"
        description={`Czy na pewno chcesz trwale usunąć zespół „${deletingTeam?.name ?? ''}”?`}
        confirmLabel="Usuń zespół"
        variant="danger"
        onConfirm={async () => {
          if (deletingTeam) await removeTeam(deletingTeam.id);
        }}
        onClose={() => setDeletingTeam(null)}
      />
    </div>
  );
}
