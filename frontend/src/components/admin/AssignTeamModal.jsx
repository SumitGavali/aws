import { useState, useEffect } from 'react';
import { Users, Phone, Check, AlertTriangle, MapPin } from 'lucide-react';
import { api } from '../../api';
import { useToast } from '../../context/ToastContext';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Spinner from '../ui/Spinner';
import { getCrewTypeLabel } from '../../config/domain';

export default function AssignTeamModal({
  isOpen,
  onClose,
  incidentId,
  incidentCode,
  onAssigned,
}) {
  const toast = useToast();
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isOpen) {
      setSelectedTeamId(null);
      setError(null);
      return;
    }

    const fetchTeams = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await api.get('/teams');
        setTeams(data);
      } catch (err) {
        setError(err.message || 'Failed to load repair crews.');
      } finally {
        setLoading(false);
      }
    };

    fetchTeams();
  }, [isOpen]);

  const handleAssign = async () => {
    if (!selectedTeamId || !incidentId) return;

    setAssigning(true);
    try {
      const res = await api.post(`/admin/incidents/${incidentId}/assign`, {
        team_id: selectedTeamId,
      });
      toast.success(res.message || 'Repair crew successfully dispatched.');
      if (onAssigned) onAssigned(res);
      onClose();
    } catch (err) {
      toast.error(err.message || 'Failed to dispatch crew.');
    } finally {
      setAssigning(false);
    }
  };

  const availableTeams = teams.filter((t) => t.is_available);
  const busyTeams = teams.filter((t) => !t.is_available);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Assign Repair Crew"
      description={`Select an available municipal crew to dispatch to ${incidentCode || `Issue #${incidentId}`}.`}
      maxWidth={520}
      footer={
        <div className="ui-modal-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <Button variant="ghost" size="sm" onClick={onClose} disabled={assigning}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleAssign}
            loading={assigning}
            disabled={!selectedTeamId || assigning}
          >
            Dispatch Crew
          </Button>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '36px 0', gap: 10, color: 'var(--text-secondary)' }}>
            <Spinner size={18} />
            <span style={{ fontSize: 13 }}>Loading repair crews...</span>
          </div>
        ) : error ? (
          <div style={{ padding: 16, background: 'var(--danger-bg)', border: '1px solid var(--danger-border)', borderRadius: 8, color: 'var(--danger-text)', fontSize: 13 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={16} />
              <span>{error}</span>
            </div>
          </div>
        ) : teams.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-secondary)', fontSize: 13 }}>
            No repair crews configured in system.
          </div>
        ) : availableTeams.length === 0 ? (
          <div style={{ padding: 14, background: 'var(--tint-amber-bg)', border: '1px solid var(--tint-amber-border)', borderRadius: 8, color: 'var(--amber-accent)', fontSize: 13 }}>
            <p style={{ fontWeight: 600, marginBottom: 4 }}>No crews currently available</p>
            <p style={{ fontSize: 12, opacity: 0.9 }}>
              All {teams.length} crews are presently assigned to active field repairs.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 360, overflowY: 'auto', paddingRight: 4 }}>
            <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: 2 }}>
              Available Crews ({availableTeams.length})
            </div>
            {availableTeams.map((team) => {
              const isSelected = selectedTeamId === team.id;
              return (
                <div
                  key={team.id}
                  onClick={() => setSelectedTeamId(team.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    borderRadius: 8,
                    border: `1px solid ${isSelected ? 'var(--primary)' : 'var(--border-default)'}`,
                    background: isSelected ? 'var(--accent-subdued)' : 'var(--bg-surface)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 8,
                        background: isSelected ? 'var(--accent-subdued)' : 'var(--tint-green-bg)',
                        color: isSelected ? 'var(--primary)' : 'var(--color-success)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Users size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                        {team.name}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                        <span style={{ color: 'var(--primary)', fontWeight: 500 }}>
                          {getCrewTypeLabel(team.type)}
                        </span>
                        {team.ward && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <MapPin size={10} /> {team.ward}
                          </span>
                        )}
                        {team.contact && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Phone size={11} />
                            {team.contact}
                          </span>
                        )}
                      </div>
                      {Array.isArray(team.skills) && team.skills.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                          {team.skills.map((sk) => (
                            <span key={sk} style={{ fontSize: 10, padding: '1px 6px', borderRadius: 999, background: 'var(--bg-surface-subdued)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                              {sk.replace(/_/g, ' ')}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: 999,
                        background: 'var(--tint-green-bg)',
                        color: 'var(--color-success)',
                        border: '1px solid var(--tint-green-border)',
                      }}
                    >
                      Ready
                    </span>
                    {isSelected && (
                      <div
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: '50%',
                          background: 'var(--primary)',
                          color: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Check size={13} strokeWidth={3} />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {busyTeams.length > 0 && (
              <>
                <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginTop: 10, marginBottom: 2 }}>
                  Deployed / Busy ({busyTeams.length})
                </div>
                {busyTeams.map((team) => (
                  <div
                    key={team.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      borderRadius: 8,
                      border: '1px solid var(--border-default)',
                      background: 'var(--bg-surface-subdued)',
                      opacity: 0.65,
                      cursor: 'not-allowed',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>
                        {team.name}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {getCrewTypeLabel(team.type)} &bull; Dispatched
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 500,
                        padding: '2px 7px',
                        borderRadius: 999,
                        background: 'var(--tint-red-bg)',
                        color: 'var(--color-critical)',
                      }}
                    >
                      Busy
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
