import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import MapComponent from '@/components/MapComponent';
import { getAvailableRides, getMyRides, acceptRide, updateDriverStatus } from '@/utils/api';
import { DEFAULT_CENTER } from '@/utils/mockData';
import { Menu, ArrowLeft, Phone, Navigation } from 'lucide-react';

const DriverDashboard = () => {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [isOnline, setIsOnline] = useState(user?.driver_status === 'online');
  const [availableRides, setAvailableRides] = useState([]);
  const [myRides, setMyRides] = useState([]);
  const [view, setView] = useState('available'); // 'available' or 'history'
  const [mapCenter] = useState(DEFAULT_CENTER);
  const [showMenu, setShowMenu] = useState(false);
  const [activeRide, setActiveRide] = useState(null);

  useEffect(() => {
    if (user?.user_type !== 'driver') {
      navigate('/auth');
    }
    loadRides();
  }, [user, navigate]);

  useEffect(() => {
    if (isOnline) {
      // Refresh available rides every 10 seconds when online
      const interval = setInterval(loadAvailableRides, 10000);
      return () => clearInterval(interval);
    }
  }, [isOnline]);

  const loadRides = async () => {
    await Promise.all([loadAvailableRides(), loadMyRides()]);
  };

  const loadAvailableRides = async () => {
    try {
      const response = await getAvailableRides();
      setAvailableRides(response.data);
    } catch (error) {
      console.error('Erreur lors du chargement des courses disponibles:', error);
    }
  };

  const loadMyRides = async () => {
    try {
      const response = await getMyRides();
      setMyRides(response.data);
      
      // Check for active ride
      const active = response.data.find(
        (ride) => ['accepted', 'driver_arriving', 'in_progress'].includes(ride.status)
      );
      if (active) {
        setActiveRide(active);
      }
    } catch (error) {
      console.error('Erreur lors du chargement de mes courses:', error);
    }
  };

  const handleToggleOnline = async (newStatus) => {
    try {
      const status = newStatus ? 'online' : 'offline';
      await updateDriverStatus(status);
      setIsOnline(newStatus);
      updateUser({ ...user, driver_status: status });
      toast.success(newStatus ? 'Vous êtes maintenant en ligne' : 'Vous êtes hors ligne');
      
      if (newStatus) {
        loadAvailableRides();
      }
    } catch (error) {
      toast.error('Erreur lors de la mise à jour du statut');
      console.error(error);
    }
  };

  const handleAcceptRide = async (rideId) => {
    try {
      const response = await acceptRide(rideId);
      toast.success('Course acceptée !');
      setActiveRide(response.data);
      navigate(`/ride/${rideId}`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erreur lors de l\'acceptation');
      console.error(error);
      // Refresh rides in case it was taken by another driver
      loadAvailableRides();
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { text: 'En attente', class: 'status-pending' },
      accepted: { text: 'Acceptée', class: 'status-accepted' },
      driver_arriving: { text: 'En route', class: 'status-accepted' },
      in_progress: { text: 'En cours', class: 'status-in-progress' },
      completed: { text: 'Terminée', class: 'status-completed' },
      cancelled: { text: 'Annulée', class: 'status-cancelled' },
    };
    const badge = badges[status] || badges.pending;
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${badge.class}`}>
        {badge.text}
      </span>
    );
  };

  const calculateDistance = (pickup, dropoff) => {
    const distance = Math.sqrt(
      Math.pow(dropoff.lat - pickup.lat, 2) + Math.pow(dropoff.lng - pickup.lng, 2)
    );
    return (distance * 111).toFixed(1); // Convert to km
  };

  return (
    <div className="h-screen w-full relative overflow-hidden driver-mode">
      {/* Map Background */}
      <MapComponent center={mapCenter} zoom={13} />

      {/* Floating Menu Button */}
      <button
        onClick={() => setShowMenu(!showMenu)}
        data-testid="menu-btn"
        className="floating-btn top-6 right-6 bg-amber-400 text-neutral-900"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Side Menu */}
      {showMenu && (
        <div className="fixed top-0 right-0 h-full w-80 bg-neutral-900 text-white shadow-2xl z-[1001] slide-up">
          <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold" style={{ fontFamily: 'Manrope, sans-serif' }}>
                Menu
              </h2>
              <button onClick={() => setShowMenu(false)} data-testid="close-menu-btn">
                <ArrowLeft className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="p-4 bg-neutral-800 rounded-xl">
                <p className="text-sm text-neutral-400">Chauffeur</p>
                <p className="font-bold text-lg">{user?.name}</p>
                <p className="text-sm text-neutral-300">{user?.phone}</p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-2xl">⭐</span>
                  <span className="text-xl font-bold">{user?.rating || 5.0}</span>
                  <span className="text-sm text-neutral-400">({user?.total_rides || 0} courses)</span>
                </div>
              </div>

              <Button
                onClick={() => {
                  navigate('/commissions');
                  setShowMenu(false);
                }}
                data-testid="view-commissions-btn"
                className="w-full justify-start text-amber-400 hover:text-amber-300 hover:bg-neutral-800"
                variant="ghost"
              >
                <span className="w-5 h-5 mr-2">💰</span>
                Commissions
              </Button>

              <Button
                onClick={() => {
                  logout();
                  navigate('/auth');
                }}
                data-testid="logout-btn"
                variant="ghost"
                className="w-full justify-start text-red-400 hover:text-red-300 hover:bg-neutral-800"
              >
                Déconnexion
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Sheet */}
      <div className="bottom-sheet driver-mode" style={{ maxHeight: '70vh' }}>
        <div className="bottom-sheet-handle" />
        
        <div className="p-6 space-y-6">
          {/* Online Status Toggle */}
          <div className="flex items-center justify-between p-4 bg-neutral-800 rounded-xl">
            <div>
              <h2 className="text-xl font-bold" style={{ fontFamily: 'Manrope, sans-serif' }}>
                {isOnline ? '🟢 En ligne' : '⚪ Hors ligne'}
              </h2>
              <p className="text-sm text-neutral-400">
                {isOnline ? 'Vous recevez des demandes' : 'Passez en ligne pour recevoir des courses'}
              </p>
            </div>
            <Switch
              data-testid="online-toggle"
              checked={isOnline}
              onCheckedChange={handleToggleOnline}
              className="scale-125"
            />
          </div>

          {/* Active Ride Alert */}
          {activeRide && (
            <div className="p-4 bg-green-900/50 border-2 border-green-500 rounded-xl">
              <p className="font-semibold mb-2">Course active en cours</p>
              <Button
                onClick={() => navigate(`/ride/${activeRide.id}`)}
                data-testid="view-active-ride-btn"
                className="w-full bg-green-600 hover:bg-green-700 text-white"
              >
                Voir la course
              </Button>
            </div>
          )}

          {/* Tabs */}
          <div className="flex gap-2">
            <Button
              onClick={() => setView('available')}
              data-testid="available-tab"
              variant={view === 'available' ? 'default' : 'ghost'}
              className={view === 'available' ? 'bg-amber-400 text-neutral-900' : 'text-white'}
            >
              Disponibles ({availableRides.length})
            </Button>
            <Button
              onClick={() => setView('history')}
              data-testid="history-tab"
              variant={view === 'history' ? 'default' : 'ghost'}
              className={view === 'history' ? 'bg-amber-400 text-neutral-900' : 'text-white'}
            >
              Historique ({myRides.length})
            </Button>
          </div>

          {/* Available Rides */}
          {view === 'available' && (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {!isOnline ? (
                <p className="text-center text-neutral-400 py-8">
                  Passez en ligne pour voir les courses disponibles
                </p>
              ) : availableRides.length === 0 ? (
                <p className="text-center text-neutral-400 py-8">
                  Aucune course disponible pour le moment
                </p>
              ) : (
                availableRides.map((ride) => (
                  <div
                    key={ride.id}
                    data-testid={`ride-${ride.id}`}
                    className="p-4 bg-neutral-800 rounded-xl space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="font-semibold text-white">
                          {ride.pickup_location.name || ride.pickup_location.address}
                        </p>
                        <p className="text-sm text-neutral-400">
                          → {ride.dropoff_location.name || ride.dropoff_location.address}
                        </p>
                        <p className="text-xs text-neutral-500 mt-1">
                          {calculateDistance(ride.pickup_location, ride.dropoff_location)} km
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold text-amber-400">
                          {ride.price.toLocaleString()} FCFA
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-sm text-neutral-400">Passager:</span>
                      <span className="text-sm font-medium text-white">{ride.passenger_name}</span>
                    </div>

                    <Button
                      onClick={() => handleAcceptRide(ride.id)}
                      data-testid={`accept-ride-${ride.id}-btn`}
                      className="w-full bg-amber-400 hover:bg-amber-500 text-neutral-900 font-bold"
                    >
                      Accepter la course
                    </Button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* History */}
          {view === 'history' && (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {myRides.length === 0 ? (
                <p className="text-center text-neutral-400 py-8">Aucune course pour le moment</p>
              ) : (
                myRides.map((ride) => (
                  <div
                    key={ride.id}
                    data-testid={`history-ride-${ride.id}`}
                    onClick={() => navigate(`/ride/${ride.id}`)}
                    className="p-4 bg-neutral-800 rounded-xl cursor-pointer hover:bg-neutral-700 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <p className="font-semibold text-white">
                          {ride.pickup_location.name || ride.pickup_location.address}
                        </p>
                        <p className="text-sm text-neutral-400">
                          → {ride.dropoff_location.name || ride.dropoff_location.address}
                        </p>
                      </div>
                      {getStatusBadge(ride.status)}
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-neutral-400">
                        {new Date(ride.created_at).toLocaleDateString('fr-FR')}
                      </span>
                      <span className="font-bold text-amber-400">{ride.price.toLocaleString()} FCFA</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DriverDashboard;