import { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Users,
  Truck,
  Package,
  Home,
  AlertTriangle,
  Plus,
  Edit2,
  Trash2,
  RotateCcw,
  ShieldAlert,
  LifeBuoy,
  HeartPulse,
  Flame,
  Send,
  Search,
  MapPin,
  Phone,
  RotateCw,
} from 'lucide-react';
import './AdminResources.css';
import { api } from '../api';
import { useToast } from '../context/ToastContext';
import {
  Button,
  Card,
  Modal,
  ConfirmDialog,
  Input,
  Select,
  EmptyState,
  SkeletonTableRow,
  ErrorBoundary,
} from '../components/ui';

// ── Helpers ─────────────────────────────────────────────────────────

const VEHICLE_TYPE_META = {
  ambulance: { label: 'Ambulance', icon: HeartPulse, color: '#EF4444' },
  fire_truck: { label: 'Fire Truck', icon: Flame, color: '#F97316' },
  boat: { label: 'Rescue Boat', icon: LifeBuoy, color: '#01AEFD' },
  supply_truck: { label: 'Supply Truck', icon: Truck, color: '#10B981' },
  suv_4x4: { label: '4x4 Rapid SUV', icon: ShieldAlert, color: '#8B5CF6' },
};

const SUPPLY_CAT_META = {
  food: { label: 'Food', color: 'border-orange-500/30 text-orange-400 bg-orange-500/10' },
  water: { label: 'Water', color: 'border-cyan-500/30 text-cyan-400 bg-cyan-500/10' },
  medical: { label: 'Medical', color: 'border-red-500/30 text-red-400 bg-red-500/10' },
  other: { label: 'Logistics', color: 'border-slate-500/30 text-slate-300 bg-slate-500/10' },
};

export default function AdminResources() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('teams'); // 'teams' | 'vehicles' | 'supplies' | 'shelters'

  // ── Summary State ──────────────────────────────────────────────────
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);

  // ── Data State ─────────────────────────────────────────────────────
  const [teams, setTeams] = useState([]);
  const [teamsLoading, setTeamsLoading] = useState(true);

  const [vehicles, setVehicles] = useState([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);

  const [supplies, setSupplies] = useState([]);
  const [suppliesLoading, setSuppliesLoading] = useState(true);

  const [shelters, setShelters] = useState([]);
  const [sheltersLoading, setSheltersLoading] = useState(true);

  // Incidents for Dispatch Modal
  const [incidents, setIncidents] = useState([]);

  // Search & Filter state per tab
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // ── Modals State ───────────────────────────────────────────────────
  // Team Modal
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null);
  const [teamForm, setTeamForm] = useState({
    name: '',
    contact: '',
    members_count: 5,
    latitude: '',
    longitude: '',
    status: 'available',
  });
  const [savingTeam, setSavingTeam] = useState(false);

  // Vehicle Modal
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [vehicleForm, setVehicleForm] = useState({
    name: '',
    type: 'ambulance',
    plate: '',
    status: 'available',
    assigned_team_id: '',
  });
  const [savingVehicle, setSavingVehicle] = useState(false);

  // Supply Modal
  const [supplyModalOpen, setSupplyModalOpen] = useState(false);
  const [editingSupply, setEditingSupply] = useState(null);
  const [supplyForm, setSupplyForm] = useState({
    item: '',
    category: 'medical',
    quantity: 0,
    unit: 'kits',
    low_stock_threshold: 10,
    location: '',
  });
  const [savingSupply, setSavingSupply] = useState(false);

  // Shelter Modal
  const [shelterModalOpen, setShelterModalOpen] = useState(false);
  const [editingShelter, setEditingShelter] = useState(null);
  const [shelterForm, setShelterForm] = useState({
    name: '',
    address: '',
    latitude: 18.5204,
    longitude: 73.8567,
    capacity: 200,
    current_occupancy: 0,
    available: true,
    contact: '',
  });
  const [savingShelter, setSavingShelter] = useState(false);

  // Dispatch / Assign to Incident Modal
  const [dispatchModalOpen, setDispatchModalOpen] = useState(false);
  const [dispatchForm, setDispatchForm] = useState({
    incident_id: '',
    team_id: '',
    vehicle_ids: [],
    supplies: [], // [{ supply_id, quantity, item, max }]
  });
  const [dispatching, setDispatching] = useState(false);

  // Release Modal
  const [releaseModalOpen, setReleaseModalOpen] = useState(false);
  const [releaseIncidentId, setReleaseIncidentId] = useState('');
  const [releasing, setReleasing] = useState(false);

  // Delete Confirm Dialog
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    type: '', // 'team' | 'vehicle' | 'supply' | 'shelter'
    id: null,
    name: '',
  });
  const [deleting, setDeleting] = useState(false);

  // ── Data Fetching ──────────────────────────────────────────────────

  const loadSummary = useCallback(async () => {
    try {
      setSummaryLoading(true);
      const data = await api.get('/admin/resources/summary');
      setSummary(data);
    } catch (err) {
      console.error('Failed to load resources summary', err);
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  const loadTeams = useCallback(async () => {
    try {
      setTeamsLoading(true);
      const data = await api.get('/admin/resources/teams');
      setTeams(data);
    } catch (err) {
      toast.error(err.message || 'Failed to load teams');
    } finally {
      setTeamsLoading(false);
    }
  }, [toast]);

  const loadVehicles = useCallback(async () => {
    try {
      setVehiclesLoading(true);
      const data = await api.get('/admin/resources/vehicles');
      setVehicles(data);
    } catch (err) {
      toast.error(err.message || 'Failed to load vehicles');
    } finally {
      setVehiclesLoading(false);
    }
  }, [toast]);

  const loadSupplies = useCallback(async () => {
    try {
      setSuppliesLoading(true);
      const data = await api.get('/admin/resources/supplies');
      setSupplies(data);
    } catch (err) {
      toast.error(err.message || 'Failed to load supplies');
    } finally {
      setSuppliesLoading(false);
    }
  }, [toast]);

  const loadShelters = useCallback(async () => {
    try {
      setSheltersLoading(true);
      const data = await api.get('/admin/resources/shelters');
      setShelters(data);
    } catch (err) {
      toast.error(err.message || 'Failed to load shelters');
    } finally {
      setSheltersLoading(false);
    }
  }, [toast]);

  const loadIncidents = useCallback(async () => {
    try {
      const data = await api.get('/admin/incidents?limit=50&status=reported,under_review,assigned,in_progress');
      setIncidents(data.items || []);
    } catch (err) {
      console.warn('Could not fetch active incidents for resource dispatch', err);
    }
  }, []);

  const reloadAll = useCallback(() => {
    loadSummary();
    loadTeams();
    loadVehicles();
    loadSupplies();
    loadShelters();
    loadIncidents();
  }, [loadSummary, loadTeams, loadVehicles, loadSupplies, loadShelters, loadIncidents]);

  useEffect(() => {
    reloadAll();
  }, [reloadAll]);

  // Reset filters when changing tabs
  useEffect(() => {
    setSearchTerm('');
    setStatusFilter('');
    setCategoryFilter('');
    setLowStockOnly(false);
  }, [activeTab]);

  // ── Quick Stock & Occupancy Handlers ────────────────────────────────

  const handleStockDelta = async (supplyId, delta) => {
    try {
      const updated = await api.patch(`/admin/resources/supplies/${supplyId}`, { delta });
      setSupplies((prev) =>
        prev.map((s) => (s.id === supplyId ? updated : s))
      );
      toast.success(`Updated stock for ${updated.item} (${updated.quantity} ${updated.unit})`);
      loadSummary();
    } catch (err) {
      toast.error(err.message || 'Failed to update stock');
    }
  };

  const handleShelterDelta = async (shelterId, deltaOccupancy) => {
    try {
      const updated = await api.patch(`/admin/resources/shelters/${shelterId}`, { delta_occupancy: deltaOccupancy });
      setShelters((prev) =>
        prev.map((s) => (s.id === shelterId ? updated : s))
      );
      toast.success(`Updated occupancy for ${updated.name} (${updated.current_occupancy}/${updated.capacity})`);
      loadSummary();
    } catch (err) {
      toast.error(err.message || 'Failed to update occupancy');
    }
  };

  const handleToggleTeamStatus = async (team) => {
    const newStatus = team.status === 'available' ? 'busy' : 'available';
    try {
      const updated = await api.patch(`/admin/resources/teams/${team.id}`, { status: newStatus });
      setTeams((prev) => prev.map((t) => (t.id === team.id ? updated : t)));
      toast.success(`Team "${team.name}" marked as ${newStatus}`);
      loadSummary();
    } catch (err) {
      toast.error(err.message || 'Failed to update team status');
    }
  };

  const handleVehicleStatusChange = async (vehicleId, newStatus) => {
    try {
      const updated = await api.patch(`/admin/resources/vehicles/${vehicleId}`, { status: newStatus });
      setVehicles((prev) => prev.map((v) => (v.id === vehicleId ? updated : v)));
      toast.success(`Vehicle status changed to ${newStatus}`);
      loadSummary();
    } catch (err) {
      toast.error(err.message || 'Failed to update vehicle status');
    }
  };

  const handleToggleShelterAvailable = async (shelter) => {
    const newAvailable = !shelter.available;
    try {
      const updated = await api.patch(`/admin/resources/shelters/${shelter.id}`, { available: newAvailable });
      setShelters((prev) => prev.map((s) => (s.id === shelter.id ? updated : s)));
      toast.success(`Shelter "${shelter.name}" is now ${newAvailable ? 'open' : 'closed'}`);
      loadSummary();
    } catch (err) {
      toast.error(err.message || 'Failed to update shelter availability');
    }
  };

  // ── Team Handlers ──────────────────────────────────────────────────

  const openCreateTeam = () => {
    setEditingTeam(null);
    setTeamForm({
      name: '',
      contact: '',
      members_count: 5,
      latitude: 18.5204,
      longitude: 73.8567,
      status: 'available',
    });
    setTeamModalOpen(true);
  };

  const openEditTeam = (team) => {
    setEditingTeam(team);
    setTeamForm({
      name: team.name,
      contact: team.contact || '',
      members_count: team.members_count || 5,
      latitude: team.latitude || '',
      longitude: team.longitude || '',
      status: team.status || 'available',
    });
    setTeamModalOpen(true);
  };

  const handleSaveTeam = async (e) => {
    e.preventDefault();
    if (!teamForm.name.trim()) {
      toast.error('Team name is required');
      return;
    }
    setSavingTeam(true);
    try {
      const payload = {
        name: teamForm.name.trim(),
        contact: teamForm.contact.trim() || null,
        members_count: parseInt(teamForm.members_count, 10) || 5,
        latitude: teamForm.latitude ? parseFloat(teamForm.latitude) : null,
        longitude: teamForm.longitude ? parseFloat(teamForm.longitude) : null,
        status: teamForm.status,
      };

      if (editingTeam) {
        await api.put(`/admin/resources/teams/${editingTeam.id}`, payload);
        toast.success(`Team "${payload.name}" updated successfully`);
      } else {
        await api.post('/admin/resources/teams', payload);
        toast.success(`Team "${payload.name}" created successfully`);
      }
      setTeamModalOpen(false);
      loadTeams();
      loadSummary();
    } catch (err) {
      toast.error(err.message || 'Failed to save team');
    } finally {
      setSavingTeam(false);
    }
  };

  // ── Vehicle Handlers ───────────────────────────────────────────────

  const openCreateVehicle = () => {
    setEditingVehicle(null);
    setVehicleForm({
      name: '',
      type: 'ambulance',
      plate: '',
      status: 'available',
      assigned_team_id: '',
    });
    setVehicleModalOpen(true);
  };

  const openEditVehicle = (veh) => {
    setEditingVehicle(veh);
    setVehicleForm({
      name: veh.name,
      type: veh.type,
      plate: veh.plate,
      status: veh.status,
      assigned_team_id: veh.assigned_team_id || '',
    });
    setVehicleModalOpen(true);
  };

  const handleSaveVehicle = async (e) => {
    e.preventDefault();
    if (!vehicleForm.name.trim() || !vehicleForm.plate.trim()) {
      toast.error('Vehicle name and license plate are required');
      return;
    }
    setSavingVehicle(true);
    try {
      const payload = {
        name: vehicleForm.name.trim(),
        type: vehicleForm.type,
        plate: vehicleForm.plate.trim().toUpperCase(),
        status: vehicleForm.status,
        assigned_team_id: vehicleForm.assigned_team_id ? parseInt(vehicleForm.assigned_team_id, 10) : null,
      };

      if (editingVehicle) {
        await api.put(`/admin/resources/vehicles/${editingVehicle.id}`, payload);
        toast.success(`Vehicle "${payload.name}" updated successfully`);
      } else {
        await api.post('/admin/resources/vehicles', payload);
        toast.success(`Vehicle "${payload.name}" registered successfully`);
      }
      setVehicleModalOpen(false);
      loadVehicles();
      loadSummary();
    } catch (err) {
      toast.error(err.message || 'Failed to save vehicle');
    } finally {
      setSavingVehicle(false);
    }
  };

  // ── Supply Handlers ────────────────────────────────────────────────

  const openCreateSupply = () => {
    setEditingSupply(null);
    setSupplyForm({
      item: '',
      category: 'medical',
      quantity: 50,
      unit: 'kits',
      low_stock_threshold: 15,
      location: 'Pune Central Warehouse',
    });
    setSupplyModalOpen(true);
  };

  const openEditSupply = (sup) => {
    setEditingSupply(sup);
    setSupplyForm({
      item: sup.item,
      category: sup.category,
      quantity: sup.quantity,
      unit: sup.unit,
      low_stock_threshold: sup.low_stock_threshold,
      location: sup.location,
    });
    setSupplyModalOpen(true);
  };

  const handleSaveSupply = async (e) => {
    e.preventDefault();
    if (!supplyForm.item.trim() || !supplyForm.location.trim()) {
      toast.error('Item name and location are required');
      return;
    }
    setSavingSupply(true);
    try {
      const payload = {
        item: supplyForm.item.trim(),
        category: supplyForm.category,
        quantity: parseInt(supplyForm.quantity, 10) || 0,
        unit: supplyForm.unit.trim() || 'units',
        low_stock_threshold: parseInt(supplyForm.low_stock_threshold, 10) || 10,
        location: supplyForm.location.trim(),
      };

      if (editingSupply) {
        await api.put(`/admin/resources/supplies/${editingSupply.id}`, payload);
        toast.success(`Supply "${payload.item}" updated successfully`);
      } else {
        await api.post('/admin/resources/supplies', payload);
        toast.success(`Supply "${payload.item}" created successfully`);
      }
      setSupplyModalOpen(false);
      loadSupplies();
      loadSummary();
    } catch (err) {
      toast.error(err.message || 'Failed to save supply');
    } finally {
      setSavingSupply(false);
    }
  };

  // ── Shelter Handlers ───────────────────────────────────────────────

  const openCreateShelter = () => {
    setEditingShelter(null);
    setShelterForm({
      name: '',
      address: '',
      latitude: 18.5204,
      longitude: 73.8567,
      capacity: 250,
      current_occupancy: 0,
      available: true,
      contact: '',
    });
    setShelterModalOpen(true);
  };

  const openEditShelter = (sh) => {
    setEditingShelter(sh);
    setShelterForm({
      name: sh.name,
      address: sh.address,
      latitude: sh.latitude,
      longitude: sh.longitude,
      capacity: sh.capacity,
      current_occupancy: sh.current_occupancy,
      available: sh.available,
      contact: sh.contact || '',
    });
    setShelterModalOpen(true);
  };

  const handleSaveShelter = async (e) => {
    e.preventDefault();
    if (!shelterForm.name.trim() || !shelterForm.address.trim()) {
      toast.error('Shelter name and address are required');
      return;
    }
    setSavingShelter(true);
    try {
      const payload = {
        name: shelterForm.name.trim(),
        address: shelterForm.address.trim(),
        latitude: parseFloat(shelterForm.latitude) || 18.5204,
        longitude: parseFloat(shelterForm.longitude) || 73.8567,
        capacity: parseInt(shelterForm.capacity, 10) || 100,
        current_occupancy: parseInt(shelterForm.current_occupancy, 10) || 0,
        available: Boolean(shelterForm.available),
        contact: shelterForm.contact.trim() || null,
      };

      if (editingShelter) {
        await api.put(`/admin/resources/shelters/${editingShelter.id}`, payload);
        toast.success(`Shelter "${payload.name}" updated successfully`);
      } else {
        await api.post('/admin/resources/shelters', payload);
        toast.success(`Shelter "${payload.name}" registered successfully`);
      }
      setShelterModalOpen(false);
      loadShelters();
      loadSummary();
    } catch (err) {
      toast.error(err.message || 'Failed to save shelter');
    } finally {
      setSavingShelter(false);
    }
  };

  // ── Delete Handler ─────────────────────────────────────────────────

  const confirmDelete = (type, id, name) => {
    setDeleteDialog({ open: true, type, id, name });
  };

  const handleDelete = async () => {
    const { type, id } = deleteDialog;
    setDeleting(true);
    try {
      if (type === 'team') {
        await api.delete(`/admin/resources/teams/${id}`);
        toast.success('Team deleted');
        loadTeams();
      } else if (type === 'vehicle') {
        await api.delete(`/admin/resources/vehicles/${id}`);
        toast.success('Vehicle deleted');
        loadVehicles();
      } else if (type === 'supply') {
        await api.delete(`/admin/resources/supplies/${id}`);
        toast.success('Supply item deleted');
        loadSupplies();
      } else if (type === 'shelter') {
        await api.delete(`/admin/resources/shelters/${id}`);
        toast.success('Shelter deleted');
        loadShelters();
      }
      loadSummary();
      setDeleteDialog({ open: false, type: '', id: null, name: '' });
    } catch (err) {
      toast.error(err.message || 'Failed to delete record');
    } finally {
      setDeleting(false);
    }
  };

  // ── Combined Dispatch / Assign Resources Handler ───────────────────

  const openDispatchModal = (preselected = {}) => {
    loadIncidents();
    setDispatchForm({
      incident_id: preselected.incident_id || (incidents[0]?.id ? String(incidents[0].id) : ''),
      team_id: preselected.team_id ? String(preselected.team_id) : '',
      vehicle_ids: preselected.vehicle_id ? [preselected.vehicle_id] : [],
      supplies: preselected.supply_id
        ? [
            {
              supply_id: preselected.supply_id,
              quantity: 10,
              item: preselected.supply_name || 'Supplies',
              max: preselected.supply_max || 100,
            },
          ]
        : [],
    });
    setDispatchModalOpen(true);
  };

  const handleToggleDispatchVehicle = (vehId) => {
    setDispatchForm((prev) => {
      const exists = prev.vehicle_ids.includes(vehId);
      return {
        ...prev,
        vehicle_ids: exists
          ? prev.vehicle_ids.filter((id) => id !== vehId)
          : [...prev.vehicle_ids, vehId],
      };
    });
  };

  const handleAddDispatchSupply = (sup) => {
    if (dispatchForm.supplies.some((s) => s.supply_id === sup.id)) return;
    setDispatchForm((prev) => ({
      ...prev,
      supplies: [
        ...prev.supplies,
        {
          supply_id: sup.id,
          item: sup.item,
          quantity: Math.min(10, sup.quantity),
          max: sup.quantity,
        },
      ],
    }));
  };

  const handleRemoveDispatchSupply = (supId) => {
    setDispatchForm((prev) => ({
      ...prev,
      supplies: prev.supplies.filter((s) => s.supply_id !== supId),
    }));
  };

  const handleDispatchSupplyQtyChange = (supId, qty) => {
    const val = parseInt(qty, 10) || 0;
    setDispatchForm((prev) => ({
      ...prev,
      supplies: prev.supplies.map((s) =>
        s.supply_id === supId ? { ...s, quantity: Math.max(1, Math.min(s.max, val)) } : s
      ),
    }));
  };

  const handleDispatchSubmit = async (e) => {
    e.preventDefault();
    if (!dispatchForm.incident_id) {
      toast.error('Please select an incident to dispatch resources to');
      return;
    }
    if (!dispatchForm.team_id && dispatchForm.vehicle_ids.length === 0 && dispatchForm.supplies.length === 0) {
      toast.error('Please select at least one team, vehicle, or supply item to allocate');
      return;
    }

    setDispatching(true);
    try {
      const payload = {
        team_id: dispatchForm.team_id ? parseInt(dispatchForm.team_id, 10) : null,
        vehicle_ids: dispatchForm.vehicle_ids.map((id) => parseInt(id, 10)),
        supplies: dispatchForm.supplies.map((s) => ({
          supply_id: s.supply_id,
          quantity: s.quantity,
        })),
      };

      const res = await api.post(`/admin/incidents/${dispatchForm.incident_id}/resources`, payload);
      toast.success(res.message || 'Emergency resources successfully dispatched!');
      setDispatchModalOpen(false);
      reloadAll();
    } catch (err) {
      toast.error(err.message || 'Failed to dispatch resources');
    } finally {
      setDispatching(false);
    }
  };

  // ── Release Resources Handler ──────────────────────────────────────

  const handleReleaseSubmit = async (e) => {
    e.preventDefault();
    if (!releaseIncidentId) {
      toast.error('Please select an incident to release resources from');
      return;
    }
    setReleasing(true);
    try {
      const res = await api.post(`/admin/incidents/${releaseIncidentId}/resources/release`);
      toast.success(res.message || 'Resources successfully freed');
      setReleaseModalOpen(false);
      reloadAll();
    } catch (err) {
      toast.error(err.message || 'Failed to release resources');
    } finally {
      setReleasing(false);
    }
  };

  // ── Filtered Collections ───────────────────────────────────────────

  const filteredTeams = useMemo(() => {
    return teams.filter((t) => {
      const matchesSearch =
        !searchTerm ||
        t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (t.contact && t.contact.includes(searchTerm)) ||
        (t.current_incident_code && t.current_incident_code.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesStatus = !statusFilter || t.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [teams, searchTerm, statusFilter]);

  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      const matchesSearch =
        !searchTerm ||
        v.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.plate.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (v.assigned_team_name && v.assigned_team_name.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesStatus = !statusFilter || v.status === statusFilter;
      const matchesCat = !categoryFilter || v.type === categoryFilter;
      return matchesSearch && matchesStatus && matchesCat;
    });
  }, [vehicles, searchTerm, statusFilter, categoryFilter]);

  const filteredSupplies = useMemo(() => {
    return supplies.filter((s) => {
      const matchesSearch =
        !searchTerm ||
        s.item.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.location.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCat = !categoryFilter || s.category === categoryFilter;
      const matchesLowStock = !lowStockOnly || s.is_low_stock;
      return matchesSearch && matchesCat && matchesLowStock;
    });
  }, [supplies, searchTerm, categoryFilter, lowStockOnly]);

  const filteredShelters = useMemo(() => {
    return shelters.filter((sh) => {
      const matchesSearch =
        !searchTerm ||
        sh.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sh.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (sh.contact && sh.contact.includes(searchTerm));
      const matchesStatus =
        statusFilter === ''
          ? true
          : statusFilter === 'available'
          ? sh.available
          : !sh.available;
      return matchesSearch && matchesStatus;
    });
  }, [shelters, searchTerm, statusFilter]);

  const handleTabKeyDown = (e, currentKey) => {
    const tabKeys = ['teams', 'vehicles', 'supplies', 'shelters'];
    const currentIndex = tabKeys.indexOf(currentKey);
    let targetIndex = -1;
    if (e.key === 'ArrowRight') {
      targetIndex = (currentIndex + 1) % tabKeys.length;
    } else if (e.key === 'ArrowLeft') {
      targetIndex = (currentIndex - 1 + tabKeys.length) % tabKeys.length;
    } else if (e.key === 'Home') {
      targetIndex = 0;
    } else if (e.key === 'End') {
      targetIndex = tabKeys.length - 1;
    }
    if (targetIndex !== -1) {
      e.preventDefault();
      const nextTab = tabKeys[targetIndex];
      setActiveTab(nextTab);
      setSearchTerm('');
      setStatusFilter('all');
      const targetBtn = document.getElementById(`tab-${nextTab}`);
      if (targetBtn) targetBtn.focus();
    }
  };

  return (
    <ErrorBoundary>
      <div className="resources-page-container">
        {/* ── Page Header ────────────────────────────────────────────── */}
        <div className="resources-header-wrap">
          <div className="resources-title-group">
            <div className="resources-title-row">
              <div className="resources-title-icon-tile">
                <Truck size={20} strokeWidth={2} />
              </div>
              <h1 className="resources-title-h1">Rescue Teams & Resources</h1>
            </div>
            <p className="resources-subtitle">
              Command personnel, dispatch vehicles, manage relief inventory, and track shelter intake.
            </p>
          </div>
          <div className="resources-header-actions">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setReleaseModalOpen(true)}
              style={{ height: '40px' }}
            >
              <RotateCcw size={16} style={{ marginRight: '8px', flexShrink: 0 }} />
              Release Resources
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => openDispatchModal()}
              style={{ height: '40px' }}
            >
              <Send size={16} style={{ marginRight: '8px', flexShrink: 0 }} />
              Dispatch to Incident
            </Button>
          </div>
        </div>

        {/* ── Top Summary Strip (4 Compact Tinted Stat Cards) ─────────── */}
        <div className="resources-summary-grid">
          <div className="resources-stat-card stat-tint-cyan">
            <div className="resources-stat-content">
              <div className="resources-stat-label">Available Teams</div>
              <div className="resources-stat-value">
                {summaryLoading ? '...' : `${summary?.available_teams ?? 0} / ${summary?.total_teams ?? 0}`}
              </div>
              <div className="resources-stat-meta">Ready for emergency deployment</div>
            </div>
            <div className="resources-stat-icon-tile">
              <Users size={20} />
            </div>
          </div>

          <div className="resources-stat-card stat-tint-blue">
            <div className="resources-stat-content">
              <div className="resources-stat-label">Vehicles in Use</div>
              <div className="resources-stat-value">
                {summaryLoading ? '...' : `${summary?.vehicles_in_use ?? 0} / ${summary?.total_vehicles ?? 0}`}
              </div>
              <div className="resources-stat-meta">Deployed on active operations</div>
            </div>
            <div className="resources-stat-icon-tile">
              <Truck size={20} />
            </div>
          </div>

          <div className="resources-stat-card stat-tint-rose">
            <div className="resources-stat-content">
              <div className="resources-stat-label">Low-Stock Supplies</div>
              <div className="resources-stat-value">
                {summaryLoading ? '...' : `${summary?.low_stock_items ?? 0}`}
              </div>
              <div className="resources-stat-meta">
                {summary?.low_stock_items > 0 ? 'Urgent restock needed' : 'All stock levels healthy'}
              </div>
            </div>
            <div className="resources-stat-icon-tile">
              <AlertTriangle size={20} />
            </div>
          </div>

          <div className="resources-stat-card stat-tint-emerald">
            <div className="resources-stat-content">
              <div className="resources-stat-label">Free Shelter Beds</div>
              <div className="resources-stat-value">
                {summaryLoading ? '...' : (summary?.free_shelter_beds ?? 0).toLocaleString()}
              </div>
              <div className="resources-stat-meta">
                Across {summary?.total_shelters ?? 0} emergency shelters
              </div>
            </div>
            <div className="resources-stat-icon-tile">
              <Home size={20} />
            </div>
          </div>
        </div>

        {/* ── Tabs Navigation Bar ────────────────────────────────────── */}
        <div className="resources-tabs-container" role="tablist" aria-label="Rescue Teams & Resources Tabs">
          <button
            type="button"
            role="tab"
            id="tab-teams"
            aria-selected={activeTab === 'teams'}
            aria-controls="panel-teams"
            tabIndex={activeTab === 'teams' ? 0 : -1}
            onKeyDown={(e) => handleTabKeyDown(e, 'teams')}
            onClick={() => { setActiveTab('teams'); setSearchTerm(''); setStatusFilter('all'); }}
            className={`resources-tab-btn ${activeTab === 'teams' ? 'is-active' : ''}`}
          >
            <Users size={18} style={{ flexShrink: 0 }} />
            <span className="resources-tab-label">Response Teams</span>
            <span className="resources-tab-count">{teams.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-vehicles"
            aria-selected={activeTab === 'vehicles'}
            aria-controls="panel-vehicles"
            tabIndex={activeTab === 'vehicles' ? 0 : -1}
            onKeyDown={(e) => handleTabKeyDown(e, 'vehicles')}
            onClick={() => { setActiveTab('vehicles'); setSearchTerm(''); setStatusFilter('all'); }}
            className={`resources-tab-btn ${activeTab === 'vehicles' ? 'is-active' : ''}`}
          >
            <Truck size={18} style={{ flexShrink: 0 }} />
            <span className="resources-tab-label">Fleet Vehicles</span>
            <span className="resources-tab-count">{vehicles.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-supplies"
            aria-selected={activeTab === 'supplies'}
            aria-controls="panel-supplies"
            tabIndex={activeTab === 'supplies' ? 0 : -1}
            onKeyDown={(e) => handleTabKeyDown(e, 'supplies')}
            onClick={() => { setActiveTab('supplies'); setSearchTerm(''); setStatusFilter('all'); }}
            className={`resources-tab-btn ${activeTab === 'supplies' ? 'is-active' : ''}`}
          >
            <Package size={18} style={{ flexShrink: 0 }} />
            <span className="resources-tab-label">Relief Supplies</span>
            <span className="resources-tab-count">{supplies.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-shelters"
            aria-selected={activeTab === 'shelters'}
            aria-controls="panel-shelters"
            tabIndex={activeTab === 'shelters' ? 0 : -1}
            onKeyDown={(e) => handleTabKeyDown(e, 'shelters')}
            onClick={() => { setActiveTab('shelters'); setSearchTerm(''); setStatusFilter('all'); }}
            className={`resources-tab-btn ${activeTab === 'shelters' ? 'is-active' : ''}`}
          >
            <Home size={18} style={{ flexShrink: 0 }} />
            <span className="resources-tab-label">Shelters</span>
            <span className="resources-tab-count">{shelters.length}</span>
          </button>
        </div>

        {/* ── Toolbar: Search, Filter, Refresh, Add Action ────────────── */}
        <div className="resources-toolbar">
          <div className="resources-search-wrap">
            <Input
              placeholder={`Search ${activeTab}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              leftIcon={Search}
              aria-label={`Search ${activeTab}`}
            />
          </div>

          <div className="resources-filter-wrap">
            {activeTab === 'teams' && (
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter teams by status"
                options={[
                  { value: 'all', label: 'All Statuses' },
                  { value: 'available', label: 'Available' },
                  { value: 'busy', label: 'Busy' },
                ]}
              />
            )}
            {activeTab === 'vehicles' && (
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter vehicles by status"
                options={[
                  { value: 'all', label: 'All Statuses' },
                  { value: 'available', label: 'Available' },
                  { value: 'in_use', label: 'In Use' },
                  { value: 'maintenance', label: 'Maintenance' },
                ]}
              />
            )}
            {activeTab === 'supplies' && (
              <Select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter supplies by category"
                options={[
                  { value: 'all', label: 'All Categories' },
                  { value: 'food', label: 'Food' },
                  { value: 'water', label: 'Water' },
                  { value: 'medical', label: 'Medical' },
                  { value: 'other', label: 'Logistics' },
                ]}
              />
            )}
            {activeTab === 'shelters' && (
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter shelters by status"
                options={[
                  { value: 'all', label: 'All Statuses' },
                  { value: 'open', label: 'Open' },
                  { value: 'closed', label: 'Full / Closed' },
                ]}
              />
            )}
          </div>

          <button
            type="button"
            onClick={reloadAll}
            className="resources-refresh-btn"
            aria-label="Refresh resources"
            title="Refresh resources data"
          >
            <RotateCw size={16} />
          </button>

          <div className="resources-add-btn">
            {activeTab === 'teams' && (
              <Button variant="primary" size="sm" onClick={openCreateTeam} style={{ height: '40px' }}>
                <Plus size={16} style={{ marginRight: '8px', flexShrink: 0 }} />
                Add Team
              </Button>
            )}
            {activeTab === 'vehicles' && (
              <Button variant="primary" size="sm" onClick={openCreateVehicle} style={{ height: '40px' }}>
                <Plus size={16} style={{ marginRight: '8px', flexShrink: 0 }} />
                Add Vehicle
              </Button>
            )}
            {activeTab === 'supplies' && (
              <Button variant="primary" size="sm" onClick={openCreateSupply} style={{ height: '40px' }}>
                <Plus size={16} style={{ marginRight: '8px', flexShrink: 0 }} />
                Add Supply
              </Button>
            )}
            {activeTab === 'shelters' && (
              <Button variant="primary" size="sm" onClick={openCreateShelter} style={{ height: '40px' }}>
                <Plus size={16} style={{ marginRight: '8px', flexShrink: 0 }} />
                Add Shelter
              </Button>
            )}
          </div>
        </div>

        {/* ── TAB 1: TEAMS ────────────────────────────────────────────── */}
        {activeTab === 'teams' && (
          <Card id="panel-teams" role="tabpanel" aria-labelledby="tab-teams" padding="none" className="resources-table-card">
            <div className="resources-table-scroll">
              <table className="resources-table">
                <colgroup>
                  <col style={{ width: '28%' }} />
                  <col style={{ width: '12%' }} />
                  <col style={{ width: '16%' }} />
                  <col style={{ width: '11%' }} />
                  <col style={{ width: '13%' }} />
                  <col style={{ width: '8%' }} />
                  <col style={{ width: '12%', minWidth: '135px' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>Team Name & Unit</th>
                    <th>Personnel</th>
                    <th>Contact</th>
                    <th>Status</th>
                    <th>Assigned Incident</th>
                    <th>Vehicles</th>
                    <th className="actions-col-3" style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {teamsLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <SkeletonTableRow key={i} columns={7} />
                    ))
                  ) : filteredTeams.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ padding: '48px 16px', textAlign: 'center' }}>
                        <EmptyState
                          icon={Users}
                          title="No teams found"
                          description={searchTerm || statusFilter !== 'all' ? 'Try clearing your filters' : 'Register your first emergency response unit.'}
                          actionLabel="Add Team"
                          onAction={openCreateTeam}
                        />
                      </td>
                    </tr>
                  ) : (
                    filteredTeams.map((team) => (
                      <tr key={team.id}>
                        <td>
                          <div className="team-name-cell">
                            <span className="team-name-text" title={team.name}>{team.name}</span>
                            <span className="team-id-text">ID #{team.id}</span>
                          </div>
                        </td>
                        <td className="cell-nowrap">
                          <div className="icon-label-inline">
                            <Users size={16} style={{ color: '#22C7FF', flexShrink: 0 }} />
                            <span>{team.members_count} members</span>
                          </div>
                        </td>
                        <td className="cell-tabular">
                          {team.contact ? (
                            <div className="icon-label-inline" title={team.contact}>
                              <Phone size={14} style={{ color: '#64748B', flexShrink: 0 }} />
                              <span>{team.contact}</span>
                            </div>
                          ) : '—'}
                        </td>
                        <td className="cell-nowrap">
                          {team.status === 'available' ? (
                            <span className="status-pill status-available">
                              <span className="status-pill-dot" />
                              Available
                            </span>
                          ) : (
                            <span className="status-pill status-busy">
                              <span className="status-pill-dot" />
                              Busy
                            </span>
                          )}
                        </td>
                        <td className="cell-nowrap">
                          {team.current_incident_code ? (
                            <span className="cell-code-chip" title={team.current_incident_code}>
                              {team.current_incident_code}
                            </span>
                          ) : (
                            <span style={{ color: '#64748B', fontSize: '12px' }}>Unassigned</span>
                          )}
                        </td>
                        <td className="cell-tabular">
                          {(team.assigned_vehicle_count ?? 0) > 0 ? (
                            <span className="icon-label-inline" style={{ color: '#22C7FF', fontWeight: 600 }}>
                              <Truck size={14} style={{ flexShrink: 0 }} />
                              <span>{team.assigned_vehicle_count} active</span>
                            </span>
                          ) : (
                            <span style={{ color: '#64748B' }}>0</span>
                          )}
                        </td>
                        <td className="actions-col-3" style={{ textAlign: 'right' }}>
                          <div className="resources-actions-group" style={{ justifyContent: 'flex-end' }}>
                            {team.status === 'available' && (
                              <button
                                type="button"
                                onClick={() => openDispatchModal({ team_id: team.id })}
                                className="resources-action-btn btn-dispatch"
                                title="Dispatch to incident"
                                aria-label={`Dispatch ${team.name} to incident`}
                              >
                                <Send size={15} />
                              </button>
                            )}
                            {team.status === 'busy' && (
                              <button
                                type="button"
                                onClick={() => handleToggleTeamStatus(team)}
                                className="resources-action-btn btn-release"
                                title="Release team"
                                aria-label={`Release ${team.name}`}
                              >
                                <RotateCcw size={15} />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditTeam(team)}
                              className="resources-action-btn"
                              title="Edit team"
                              aria-label={`Edit ${team.name}`}
                            >
                              <Edit2 size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => confirmDelete('team', team.id, team.name)}
                              className="resources-action-btn btn-delete"
                              title="Delete team"
                              aria-label={`Delete ${team.name}`}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* ── TAB 2: VEHICLES ─────────────────────────────────────────── */}
        {activeTab === 'vehicles' && (
          <Card id="panel-vehicles" role="tabpanel" aria-labelledby="tab-vehicles" padding="none" className="resources-table-card">
            <div className="resources-table-scroll">
              <table className="resources-table">
                <colgroup>
                  <col style={{ width: '26%' }} />
                  <col style={{ width: '13%' }} />
                  <col style={{ width: '22%' }} />
                  <col style={{ width: '12%' }} />
                  <col style={{ width: '12%' }} />
                  <col style={{ width: '15%', minWidth: '135px' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>Vehicle & Plate</th>
                    <th>Type</th>
                    <th>Assigned Team</th>
                    <th>Status</th>
                    <th>Active Incident</th>
                    <th className="actions-col-3" style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {vehiclesLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <SkeletonTableRow key={i} columns={6} />
                    ))
                  ) : filteredVehicles.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: '48px 16px', textAlign: 'center' }}>
                        <EmptyState
                          icon={Truck}
                          title="No vehicles found"
                          description={searchTerm || statusFilter !== 'all' ? 'Try clearing your filters' : 'Register your emergency fleet vehicles.'}
                          actionLabel="Add Vehicle"
                          onAction={openCreateVehicle}
                        />
                      </td>
                    </tr>
                  ) : (
                    filteredVehicles.map((veh) => {
                      const meta = VEHICLE_TYPE_META[veh.type] || { label: veh.type, icon: Truck, color: '#94A3B8' };
                      const IconComp = meta.icon;

                      return (
                        <tr key={veh.id}>
                          <td>
                            <div className="team-name-cell">
                              <span className="team-name-text" title={veh.name}>{veh.name}</span>
                              <span className="vehicle-plate-badge" title={veh.plate}>
                                {veh.plate}
                              </span>
                            </div>
                          </td>
                          <td className="cell-nowrap">
                            <div className="icon-label-inline" title={meta.label}>
                              <IconComp size={16} style={{ color: meta.color, flexShrink: 0 }} />
                              <span>{meta.label}</span>
                            </div>
                          </td>
                          <td>
                            {veh.assigned_team_name ? (
                              <span className="resources-cell-ellipsis" title={veh.assigned_team_name} style={{ color: '#E2E8F0', fontWeight: 500 }}>
                                {veh.assigned_team_name}
                              </span>
                            ) : (
                              <span style={{ color: '#64748B' }}>Unassigned</span>
                            )}
                          </td>
                          <td className="cell-nowrap">
                            {veh.status === 'available' ? (
                              <span className="status-pill status-available">
                                <span className="status-pill-dot" />
                                Available
                              </span>
                            ) : veh.status === 'in_use' ? (
                              <span className="status-pill status-busy">
                                <span className="status-pill-dot" />
                                In Use
                              </span>
                            ) : (
                              <span className="status-pill status-maintenance">
                                <span className="status-pill-dot" />
                                Maintenance
                              </span>
                            )}
                          </td>
                          <td className="cell-nowrap">
                            {veh.current_incident_code ? (
                              <span className="cell-code-chip" title={veh.current_incident_code}>
                                {veh.current_incident_code}
                              </span>
                            ) : (
                              <span style={{ color: '#64748B', fontSize: '12px' }}>None</span>
                            )}
                          </td>
                          <td className="actions-col-3" style={{ textAlign: 'right' }}>
                            <div className="resources-actions-group" style={{ justifyContent: 'flex-end' }}>
                              {veh.status === 'available' && (
                                <button
                                  type="button"
                                  onClick={() => openDispatchModal({ vehicle_id: veh.id })}
                                  className="resources-action-btn btn-dispatch"
                                  title="Dispatch vehicle"
                                  aria-label={`Dispatch vehicle ${veh.name}`}
                                >
                                  <Send size={15} />
                                </button>
                              )}
                              {veh.status === 'in_use' && (
                                <button
                                  type="button"
                                  onClick={() => handleVehicleStatusChange(veh.id, 'available')}
                                  className="resources-action-btn btn-release"
                                  title="Release vehicle to available"
                                  aria-label={`Release vehicle ${veh.name}`}
                                >
                                  <RotateCcw size={15} />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditVehicle(veh)}
                                className="resources-action-btn"
                                title="Edit vehicle"
                                aria-label={`Edit vehicle ${veh.name}`}
                              >
                                <Edit2 size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => confirmDelete('vehicle', veh.id, veh.name)}
                                className="resources-action-btn btn-delete"
                                title="Delete vehicle"
                                aria-label={`Delete vehicle ${veh.name}`}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* ── TAB 3: SUPPLIES ─────────────────────────────────────────── */}
        {activeTab === 'supplies' && (
          <Card id="panel-supplies" role="tabpanel" aria-labelledby="tab-supplies" padding="none" className="resources-table-card">
            <div className="resources-table-scroll">
              <table className="resources-table">
                <colgroup>
                  <col style={{ width: '24%' }} />
                  <col style={{ width: '11%' }} />
                  <col style={{ width: '20%' }} />
                  <col style={{ width: '25%' }} />
                  <col style={{ width: '10%' }} />
                  <col style={{ width: '10%', minWidth: '135px' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>Supply Item</th>
                    <th>Category</th>
                    <th>Location</th>
                    <th>Current Stock & Quick Delta</th>
                    <th>Status</th>
                    <th className="actions-col-3" style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {suppliesLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <SkeletonTableRow key={i} columns={6} />
                    ))
                  ) : filteredSupplies.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: '48px 16px', textAlign: 'center' }}>
                        <EmptyState
                          icon={Package}
                          title="No supplies found"
                          description={searchTerm || categoryFilter !== 'all' ? 'Try clearing your filters' : 'Add relief supplies and inventory items.'}
                          actionLabel="Add Supply Item"
                          onAction={openCreateSupply}
                        />
                      </td>
                    </tr>
                  ) : (
                    filteredSupplies.map((sup) => {
                      const catMeta = SUPPLY_CAT_META[sup.category] || SUPPLY_CAT_META.other;

                      return (
                        <tr key={sup.id}>
                          <td>
                            <div className="team-name-cell">
                              <span className="team-name-text" title={sup.item}>{sup.item}</span>
                              <span className="team-id-text">ID #{sup.id} • Min: {sup.low_stock_threshold}</span>
                            </div>
                          </td>
                          <td className="cell-nowrap">
                            <span style={{
                              display: 'inline-block',
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontSize: '11px',
                              fontWeight: 600,
                              background: 'rgba(255, 255, 255, 0.05)',
                              border: '1px solid rgba(255, 255, 255, 0.1)',
                              color: '#E2E8F0',
                            }}>
                              {catMeta.label}
                            </span>
                          </td>
                          <td>
                            <div className="icon-label-inline" title={sup.location} style={{ color: '#94A3B8', fontSize: '12px' }}>
                              <MapPin size={14} style={{ color: '#64748B', flexShrink: 0 }} />
                              <span className="resources-cell-ellipsis">{sup.location}</span>
                            </div>
                          </td>
                          <td>
                            <div className="stock-control-wrap">
                              <span className="stock-qty-badge">
                                {sup.quantity.toLocaleString()} {sup.unit}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleStockDelta(sup.id, -5)}
                                className="stock-delta-btn"
                                title="Subtract 5"
                                aria-label={`Subtract 5 ${sup.unit} from ${sup.item}`}
                              >
                                -5
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStockDelta(sup.id, -1)}
                                className="stock-delta-btn"
                                title="Subtract 1"
                                aria-label={`Subtract 1 ${sup.unit} from ${sup.item}`}
                              >
                                -1
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStockDelta(sup.id, 1)}
                                className="stock-delta-btn"
                                title="Add 1"
                                aria-label={`Add 1 ${sup.unit} to ${sup.item}`}
                              >
                                +1
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStockDelta(sup.id, 5)}
                                className="stock-delta-btn"
                                title="Add 5"
                                aria-label={`Add 5 ${sup.unit} to ${sup.item}`}
                              >
                                +5
                              </button>
                            </div>
                          </td>
                          <td className="cell-nowrap">
                            {sup.is_low_stock ? (
                              <span className="status-pill status-busy">
                                <AlertTriangle size={13} style={{ flexShrink: 0 }} />
                                Low stock
                              </span>
                            ) : (
                              <span className="status-pill status-available">
                                <span className="status-pill-dot" />
                                Healthy
                              </span>
                            )}
                          </td>
                          <td className="actions-col-3" style={{ textAlign: 'right' }}>
                            <div className="resources-actions-group" style={{ justifyContent: 'flex-end' }}>
                              {sup.quantity > 0 && (
                                <button
                                  type="button"
                                  onClick={() => openDispatchModal({ supply_id: sup.id, supply_name: sup.item, supply_max: sup.quantity })}
                                  className="resources-action-btn btn-dispatch"
                                  title="Allocate to incident"
                                  aria-label={`Allocate ${sup.item} to incident`}
                                >
                                  <Send size={15} />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditSupply(sup)}
                                className="resources-action-btn"
                                title="Edit supply"
                                aria-label={`Edit ${sup.item}`}
                              >
                                <Edit2 size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => confirmDelete('supply', sup.id, sup.item)}
                                className="resources-action-btn btn-delete"
                                title="Delete supply"
                                aria-label={`Delete ${sup.item}`}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* ── TAB 4: SHELTERS ─────────────────────────────────────────── */}
        {activeTab === 'shelters' && (
          <Card id="panel-shelters" role="tabpanel" aria-labelledby="tab-shelters" padding="none" className="resources-table-card">
            <div className="resources-table-scroll">
              <table className="resources-table">
                <colgroup>
                  <col style={{ width: '30%' }} />
                  <col style={{ width: '14%' }} />
                  <col style={{ width: '28%' }} />
                  <col style={{ width: '10%' }} />
                  <col style={{ width: '18%', minWidth: '175px' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>Shelter & Address</th>
                    <th>Contact</th>
                    <th>Capacity & Occupancy</th>
                    <th>Status</th>
                    <th className="actions-col-4" style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sheltersLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <SkeletonTableRow key={i} columns={5} />
                    ))
                  ) : filteredShelters.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ padding: '48px 16px', textAlign: 'center' }}>
                        <EmptyState
                          icon={Home}
                          title="No shelters found"
                          description={searchTerm || statusFilter !== 'all' ? 'Try clearing your filters' : 'Register your emergency shelters.'}
                          actionLabel="Add Shelter"
                          onAction={openCreateShelter}
                        />
                      </td>
                    </tr>
                  ) : (
                    filteredShelters.map((sh) => (
                      <tr key={sh.id}>
                        <td>
                          <div className="team-name-cell">
                            <span className="team-name-text" title={sh.name}>{sh.name}</span>
                            <div className="shelter-address-row" title={sh.address}>
                              <MapPin size={13} style={{ color: '#64748B', flexShrink: 0, marginTop: '2px' }} />
                              <span className="shelter-address-clamp">{sh.address}</span>
                            </div>
                          </div>
                        </td>
                        <td className="cell-tabular">
                          {sh.contact ? (
                            <div className="icon-label-inline" title={sh.contact}>
                              <Phone size={14} style={{ color: '#64748B', flexShrink: 0 }} />
                              <span>{sh.contact}</span>
                            </div>
                          ) : '—'}
                        </td>
                        <td>
                          <div className="capacity-progress-cell">
                            <div className="capacity-progress-header">
                              <span style={{ color: '#E2E8F0', fontWeight: 600 }}>
                                {sh.current_occupancy} / {sh.capacity} beds
                              </span>
                              <span style={{ color: '#22C7FF', fontWeight: 600 }}>
                                {sh.free_beds} free ({sh.occupancy_pct}%)
                              </span>
                            </div>
                            <div className="capacity-progress-track">
                              <div
                                className={`capacity-progress-fill ${
                                  sh.occupancy_pct > 90
                                    ? 'capacity-fill-red'
                                    : sh.occupancy_pct > 70
                                    ? 'capacity-fill-amber'
                                    : 'capacity-fill-green'
                                }`}
                                style={{ width: `${Math.min(100, sh.occupancy_pct)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="cell-nowrap">
                          <button
                            type="button"
                            onClick={() => handleToggleShelterAvailable(sh)}
                            className={`status-pill ${sh.available ? 'status-available' : 'status-busy'}`}
                            style={{ cursor: 'pointer', background: 'none', border: '1px solid currentColor' }}
                            title={sh.available ? 'Click to mark Closed' : 'Click to mark Open'}
                          >
                            <span className="status-pill-dot" />
                            {sh.available ? 'Open' : 'Full / Closed'}
                          </button>
                        </td>
                        <td className="actions-col-4" style={{ textAlign: 'right' }}>
                          <div className="resources-actions-group" style={{ justifyContent: 'flex-end' }}>
                            <button
                              type="button"
                              onClick={() => handleShelterDelta(sh.id, -10)}
                              className="stock-delta-btn"
                              title="Discharge 10 beds"
                              aria-label={`Discharge 10 beds from ${sh.name}`}
                            >
                              -10
                            </button>
                            <button
                              type="button"
                              onClick={() => handleShelterDelta(sh.id, 10)}
                              className="stock-delta-btn"
                              title="Intake 10 beds"
                              aria-label={`Intake 10 beds into ${sh.name}`}
                            >
                              +10
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditShelter(sh)}
                              className="resources-action-btn"
                              title="Edit shelter"
                              aria-label={`Edit ${sh.name}`}
                            >
                              <Edit2 size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => confirmDelete('shelter', sh.id, sh.name)}
                              className="resources-action-btn btn-delete"
                              title="Delete shelter"
                              aria-label={`Delete ${sh.name}`}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}

      {/* ── MODAL: TEAM ADD / EDIT ──────────────────────────────────── */}
        <Modal
          isOpen={teamModalOpen}
          onClose={() => setTeamModalOpen(false)}
          title={editingTeam ? 'Edit Response Team' : 'Register Response Team'}
        >
          <form onSubmit={handleSaveTeam} className="space-y-4">
            <Input
              label="Team Name"
              required
              value={teamForm.name}
              onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
              placeholder="e.g. Pune Fire Brigade - Unit 4"
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Emergency Contact"
                value={teamForm.contact}
                onChange={(e) => setTeamForm({ ...teamForm, contact: e.target.value })}
                placeholder="+91 20 2544 0101"
              />
              <Input
                label="Members Count"
                type="number"
                min="1"
                required
                value={teamForm.members_count}
                onChange={(e) => setTeamForm({ ...teamForm, members_count: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Latitude"
                type="number"
                step="any"
                value={teamForm.latitude}
                onChange={(e) => setTeamForm({ ...teamForm, latitude: e.target.value })}
                placeholder="18.5204"
              />
              <Input
                label="Longitude"
                type="number"
                step="any"
                value={teamForm.longitude}
                onChange={(e) => setTeamForm({ ...teamForm, longitude: e.target.value })}
                placeholder="73.8567"
              />
            </div>
            <Select
              label="Availability Status"
              value={teamForm.status}
              onChange={(e) => setTeamForm({ ...teamForm, status: e.target.value })}
              options={[
                { value: 'available', label: 'Available for Dispatch' },
                { value: 'busy', label: 'Busy / Deployed on Field' },
              ]}
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <Button type="button" variant="outline" onClick={() => setTeamModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={savingTeam}>
                {editingTeam ? 'Save Changes' : 'Create Team'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* ── MODAL: VEHICLE ADD / EDIT ───────────────────────────────── */}
        <Modal
          isOpen={vehicleModalOpen}
          onClose={() => setVehicleModalOpen(false)}
          title={editingVehicle ? 'Edit Vehicle' : 'Register Fleet Vehicle'}
        >
          <form onSubmit={handleSaveVehicle} className="space-y-4">
            <Input
              label="Vehicle Name"
              required
              value={vehicleForm.name}
              onChange={(e) => setVehicleForm({ ...vehicleForm, name: e.target.value })}
              placeholder="e.g. Kothrud High-Water Fire Tender"
            />
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Vehicle Type"
                value={vehicleForm.type}
                onChange={(e) => setVehicleForm({ ...vehicleForm, type: e.target.value })}
                options={[
                  { value: 'ambulance', label: 'Ambulance' },
                  { value: 'fire_truck', label: 'Fire Truck' },
                  { value: 'boat', label: 'Rescue Boat' },
                  { value: 'supply_truck', label: 'Supply Truck' },
                  { value: 'suv_4x4', label: '4x4 Rapid SUV' },
                ]}
              />
              <Input
                label="License Plate"
                required
                value={vehicleForm.plate}
                onChange={(e) => setVehicleForm({ ...vehicleForm, plate: e.target.value })}
                placeholder="MH-12-AB-1234"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Status"
                value={vehicleForm.status}
                onChange={(e) => setVehicleForm({ ...vehicleForm, status: e.target.value })}
                options={[
                  { value: 'available', label: 'Available' },
                  { value: 'in_use', label: 'In Use / Deployed' },
                  { value: 'maintenance', label: 'Maintenance' },
                ]}
              />
              <Select
                label="Assigned Team"
                value={vehicleForm.assigned_team_id}
                onChange={(e) => setVehicleForm({ ...vehicleForm, assigned_team_id: e.target.value })}
                options={[
                  { value: '', label: 'None (Reserve Pool)' },
                  ...teams.map((t) => ({ value: String(t.id), label: t.name })),
                ]}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <Button type="button" variant="outline" onClick={() => setVehicleModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={savingVehicle}>
                {editingVehicle ? 'Save Changes' : 'Register Vehicle'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* ── MODAL: SUPPLY ADD / EDIT ────────────────────────────────── */}
        <Modal
          isOpen={supplyModalOpen}
          onClose={() => setSupplyModalOpen(false)}
          title={editingSupply ? 'Edit Supply Item' : 'Add Emergency Supply'}
        >
          <form onSubmit={handleSaveSupply} className="space-y-4">
            <Input
              label="Item Name"
              required
              value={supplyForm.item}
              onChange={(e) => setSupplyForm({ ...supplyForm, item: e.target.value })}
              placeholder="e.g. Trauma Surgical Kits"
            />
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Category"
                value={supplyForm.category}
                onChange={(e) => setSupplyForm({ ...supplyForm, category: e.target.value })}
                options={[
                  { value: 'medical', label: 'Medical' },
                  { value: 'water', label: 'Water' },
                  { value: 'food', label: 'Food' },
                  { value: 'other', label: 'Logistics / Other' },
                ]}
              />
              <Input
                label="Unit of Measure"
                required
                value={supplyForm.unit}
                onChange={(e) => setSupplyForm({ ...supplyForm, unit: e.target.value })}
                placeholder="kits, boxes, liters"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Current Quantity"
                type="number"
                min="0"
                required
                value={supplyForm.quantity}
                onChange={(e) => setSupplyForm({ ...supplyForm, quantity: e.target.value })}
              />
              <Input
                label="Low-Stock Threshold"
                type="number"
                min="0"
                required
                value={supplyForm.low_stock_threshold}
                onChange={(e) => setSupplyForm({ ...supplyForm, low_stock_threshold: e.target.value })}
              />
            </div>
            <Input
              label="Storage Location / Warehouse"
              required
              value={supplyForm.location}
              onChange={(e) => setSupplyForm({ ...supplyForm, location: e.target.value })}
              placeholder="e.g. Swargate Central Relief Depot"
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <Button type="button" variant="outline" onClick={() => setSupplyModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={savingSupply}>
                {editingSupply ? 'Save Changes' : 'Add Item'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* ── MODAL: SHELTER ADD / EDIT ───────────────────────────────── */}
        <Modal
          isOpen={shelterModalOpen}
          onClose={() => setShelterModalOpen(false)}
          title={editingShelter ? 'Edit Emergency Shelter' : 'Register Shelter'}
        >
          <form onSubmit={handleSaveShelter} className="space-y-4">
            <Input
              label="Shelter Name"
              required
              value={shelterForm.name}
              onChange={(e) => setShelterForm({ ...shelterForm, name: e.target.value })}
              placeholder="e.g. Balewadi Sports Complex Refuge Center"
            />
            <Input
              label="Full Address"
              required
              value={shelterForm.address}
              onChange={(e) => setShelterForm({ ...shelterForm, address: e.target.value })}
              placeholder="Balewadi Stadium Road, Pune"
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Total Capacity (Beds)"
                type="number"
                min="1"
                required
                value={shelterForm.capacity}
                onChange={(e) => setShelterForm({ ...shelterForm, capacity: e.target.value })}
              />
              <Input
                label="Current Occupancy"
                type="number"
                min="0"
                required
                value={shelterForm.current_occupancy}
                onChange={(e) => setShelterForm({ ...shelterForm, current_occupancy: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Latitude"
                type="number"
                step="any"
                required
                value={shelterForm.latitude}
                onChange={(e) => setShelterForm({ ...shelterForm, latitude: e.target.value })}
              />
              <Input
                label="Longitude"
                type="number"
                step="any"
                required
                value={shelterForm.longitude}
                onChange={(e) => setShelterForm({ ...shelterForm, longitude: e.target.value })}
              />
            </div>
            <Input
              label="Shelter Coordinator Contact"
              value={shelterForm.contact}
              onChange={(e) => setShelterForm({ ...shelterForm, contact: e.target.value })}
              placeholder="+91 20 2737 4000"
            />
            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="shelter-available-check"
                checked={shelterForm.available}
                onChange={(e) => setShelterForm({ ...shelterForm, available: e.target.checked })}
                className="h-4 w-4 rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-cyan-500"
              />
              <label htmlFor="shelter-available-check" className="text-sm text-slate-300">
                Shelter is actively open and accepting evacuated citizens
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <Button type="button" variant="outline" onClick={() => setShelterModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={savingShelter}>
                {editingShelter ? 'Save Changes' : 'Register Shelter'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* ── MODAL: COMBINED DISPATCH TO INCIDENT ────────────────────── */}
        <Modal
          isOpen={dispatchModalOpen}
          onClose={() => setDispatchModalOpen(false)}
          title="Dispatch Emergency Resources to Incident"
        >
          <form onSubmit={handleDispatchSubmit} className="space-y-4">
            {/* Incident Picker */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Target Incident *
              </label>
              <select
                value={dispatchForm.incident_id}
                onChange={(e) => setDispatchForm({ ...dispatchForm, incident_id: e.target.value })}
                required
                className="w-full bg-[#111C26] border border-[#243442] rounded-lg text-sm text-slate-200 px-3 py-2.5 focus:outline-none focus:border-cyan-500 font-mono"
              >
                <option value="">-- Select Active Emergency Incident --</option>
                {incidents.map((inc) => (
                  <option key={inc.id} value={inc.id}>
                    [{inc.public_code}] {inc.category.toUpperCase()} &mdash; {inc.address} ({inc.priority})
                  </option>
                ))}
              </select>
            </div>

            {/* Select Team */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Assign Response Team (Optional)
              </label>
              <select
                value={dispatchForm.team_id}
                onChange={(e) => setDispatchForm({ ...dispatchForm, team_id: e.target.value })}
                className="w-full bg-[#111C26] border border-[#243442] rounded-lg text-sm text-slate-200 px-3 py-2.5 focus:outline-none focus:border-cyan-500"
              >
                <option value="">-- No Team (Supplies / Vehicles Only) --</option>
                {teams
                  .filter((t) => t.status === 'available' || String(t.id) === dispatchForm.team_id)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.members_count} members)
                    </option>
                  ))}
              </select>
            </div>

            {/* Select Vehicles (Checkboxes) */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Assign Fleet Vehicles ({dispatchForm.vehicle_ids.length} selected)
              </label>
              <div className="max-h-36 overflow-y-auto space-y-1.5 p-2 bg-[#0C1117] border border-[#243442] rounded-lg">
                {vehicles
                  .filter((v) => v.status === 'available' || dispatchForm.vehicle_ids.includes(v.id))
                  .map((v) => {
                    const isChecked = dispatchForm.vehicle_ids.includes(v.id);
                    return (
                      <label
                        key={v.id}
                        className={`flex items-center justify-between p-2 rounded cursor-pointer transition-colors ${
                          isChecked ? 'bg-cyan-950/60 border border-cyan-800/60' : 'hover:bg-slate-800/40'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleDispatchVehicle(v.id)}
                            className="h-4 w-4 rounded bg-slate-800 border-slate-700 text-cyan-500 focus:ring-cyan-500"
                          />
                          <span className="text-sm font-medium text-slate-200">{v.name}</span>
                        </div>
                        <span className="text-xs font-mono text-cyan-400 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                          {v.plate}
                        </span>
                      </label>
                    );
                  })}
                {vehicles.filter((v) => v.status === 'available').length === 0 && (
                  <div className="text-xs text-slate-500 p-2 text-center">No available vehicles in reserve</div>
                )}
              </div>
            </div>

            {/* Allocate Supplies */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Allocate Supplies
                </label>
                <div className="relative">
                  <select
                    onChange={(e) => {
                      const sup = supplies.find((s) => String(s.id) === e.target.value);
                      if (sup) handleAddDispatchSupply(sup);
                      e.target.value = '';
                    }}
                    defaultValue=""
                    className="text-xs bg-slate-800 border border-slate-700 text-cyan-300 rounded px-2 py-1"
                  >
                    <option value="" disabled>
                      + Add item from inventory...
                    </option>
                    {supplies
                      .filter((s) => s.quantity > 0 && !dispatchForm.supplies.some((ds) => ds.supply_id === s.id))
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.item} ({s.quantity} {s.unit} in stock)
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {dispatchForm.supplies.length === 0 ? (
                <div className="p-3 bg-[#0C1117] border border-[#243442] rounded-lg text-center text-xs text-slate-500">
                  No supplies attached. Select an item above to decrement from warehouse.
                </div>
              ) : (
                <div className="space-y-2 p-2 bg-[#0C1117] border border-[#243442] rounded-lg">
                  {dispatchForm.supplies.map((item) => (
                    <div key={item.supply_id} className="flex items-center justify-between gap-2 p-1.5 bg-slate-900 rounded border border-slate-800">
                      <span className="text-xs text-slate-200 font-medium truncate flex-1">{item.item}</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-slate-400">Qty:</span>
                        <input
                          type="number"
                          min="1"
                          max={item.max}
                          value={item.quantity}
                          onChange={(e) => handleDispatchSupplyQtyChange(item.supply_id, e.target.value)}
                          className="w-16 px-1.5 py-0.5 text-xs bg-slate-800 border border-slate-700 rounded text-center text-cyan-300 font-mono"
                        />
                        <span className="text-xs text-slate-500 font-mono">/ {item.max}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveDispatchSupply(item.supply_id)}
                          className="p-1 text-slate-500 hover:text-rose-400"
                        >
                          &times;
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <Button type="button" variant="outline" onClick={() => setDispatchModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={dispatching} className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold">
                <Send className="h-4 w-4 mr-1.5" /> Confirm Dispatch
              </Button>
            </div>
          </form>
        </Modal>

        {/* ── MODAL: RELEASE RESOURCES ────────────────────────────────── */}
        <Modal
          isOpen={releaseModalOpen}
          onClose={() => setReleaseModalOpen(false)}
          title="Release Resources From Incident"
        >
          <form onSubmit={handleReleaseSubmit} className="space-y-4">
            <p className="text-xs text-slate-400">
              Select an incident to free all assigned rescue teams and fleet vehicles back into the available reserve.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Target Incident *
              </label>
              <select
                value={releaseIncidentId}
                onChange={(e) => setReleaseIncidentId(e.target.value)}
                required
                className="w-full bg-[#111C26] border border-[#243442] rounded-lg text-sm text-slate-200 px-3 py-2.5 focus:outline-none focus:border-cyan-500 font-mono"
              >
                <option value="">-- Select Incident --</option>
                {incidents.map((inc) => (
                  <option key={inc.id} value={inc.id}>
                    [{inc.public_code}] {inc.address} ({inc.status})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <Button type="button" variant="outline" onClick={() => setReleaseModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={releasing}>
                Release Resources
              </Button>
            </div>
          </form>
        </Modal>

        {/* ── DELETE CONFIRMATION DIALOG ──────────────────────────────── */}
        <ConfirmDialog
          isOpen={deleteDialog.open}
          onClose={() => setDeleteDialog({ open: false, type: '', id: null, name: '' })}
          onConfirm={handleDelete}
          title={`Delete ${deleteDialog.type}`}
          message={`Are you sure you want to permanently delete "${deleteDialog.name}"? This action cannot be undone.`}
          confirmLabel={deleting ? 'Deleting...' : 'Delete'}
          variant="danger"
        />
      </div>
    </ErrorBoundary>
  );
}
