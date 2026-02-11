import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import MapComponent from '@/components/MapComponent';
import { createRide, getMyRides } from '@/utils/api';
import { DEFAULT_CENTER, POPULAR_LOCATIONS, generateRoutePoints } from '@/utils/mockData';
import { Search, MapPin, Menu, History, User, ArrowLeft, Check } from 'lucide-react';

const PassengerDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [view, setView] = useState('map'); // 'map', 'booking', 'history', 'profile'
  const [mapCenter, setMapCenter] = useState(DEFAULT_CENTER);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredLocations, setFilteredLocations] = useState([]);
  const [pickup, setPickup] = useState(null);
  const [dropoff, setDropoff] = useState(null);
  const [selectingFor, setSelectingFor] = useState(null); // 'pickup' or 'dropoff'
  const [estimatedPrice, setEstimatedPrice] = useState(null);
  const [selectedPayment, setSelectedPayment] = useState('wave');
  const [myRides, setMyRides] = useState([]);
  const [activeRide, setActiveRide] = useState(null);
  const [showMenu, setShowMenu] = useState(false);

  useEffect(() => {
    if (user?.user_type !== 'passenger') {
      navigate('/auth');
    }
    loadMyRides();
  }, [user, navigate]);

  // Filter locations based on search
  useEffect(() => {
    if (searchQuery.trim()) {
      const filtered = POPULAR_LOCATIONS.filter(
        (loc) =>
          loc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          loc.address.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredLocations(filtered);
    } else {
      setFilteredLocations([]);
    }
  }, [searchQuery]);

  // Calculate price when both locations are set
  useEffect(() => {
    if (pickup && dropoff) {
      const distance = Math.sqrt(
        Math.pow(dropoff.lat - pickup.lat, 2) + Math.pow(dropoff.lng - pickup.lng, 2)
      );
      const estimatedKm = distance * 111;
      const price = 2000 + estimatedKm * 500;
      setEstimatedPrice(Math.round(price / 100) * 100);
    } else {
      setEstimatedPrice(null);
    }
  }, [pickup, dropoff]);

  const loadMyRides = async () => {
    try {
      const response = await getMyRides();
      setMyRides(response.data);
      
      // Check for active ride
      const active = response.data.find(
        (ride) => ['pending', 'accepted', 'driver_arriving', 'in_progress'].includes(ride.status)
      );
      if (active) {
        setActiveRide(active);
      }
    } catch (error) {
      console.error('Erreur lors du chargement des courses:', error);
    }
  };

  const handleSelectLocation = (location) => {
    if (selectingFor === 'pickup') {
      setPickup(location);
      setMapCenter({ lat: location.lat, lng: location.lng });
    } else if (selectingFor === 'dropoff') {
      setDropoff(location);
      setMapCenter({ lat: location.lat, lng: location.lng });
    }
    setSearchQuery('');
    setSelectingFor(null);
  };

  const handleBookRide = async () => {
    if (!pickup || !dropoff) {
      toast.error('Veuillez sélectionner le départ et la destination');
      return;
    }

    try {
      const rideData = {
        pickup_location: pickup,
        dropoff_location: dropoff,
        payment_method: selectedPayment,
      };

      const response = await createRide(rideData);
      toast.success('Course demandée ! Recherche d\'un chauffeur...');
      setActiveRide(response.data);
      setView('tracking');
      // Navigate to tracking page
      navigate(`/ride/${response.data.id}`);
    } catch (error) {
      toast.error('Erreur lors de la réservation');
      console.error(error);
    }
  };

  const paymentMethods = [
    { id: 'wave', name: 'Wave', color: 'payment-wave' },
    { id: 'orange_money', name: 'Orange Money', color: 'payment-orange' },
    { id: 'freemoney', name: 'Freemoney', color: 'payment-freemoney' },
    { id: 'cash', name: 'Cash', color: 'payment-cash' },
  ];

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

  return (
    <div className="h-screen w-full relative overflow-hidden">
      {/* Map Background */}
      <MapComponent
        center={mapCenter}
        zoom={13}
        pickup={pickup}
        dropoff={dropoff}
        route={pickup && dropoff ? generateRoutePoints(pickup, dropoff) : null}
      />

      {/* Floating Menu Button */}
      <button
        onClick={() => setShowMenu(!showMenu)}
        data-testid="menu-btn"
        className="floating-btn top-6 right-6 bg-white text-neutral-900"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Side Menu */}
      {showMenu && (
        <div className="fixed top-0 right-0 h-full w-80 bg-white shadow-2xl z-[1001] slide-up">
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
              <div className="p-4 bg-neutral-50 rounded-xl">
                <p className="text-sm text-neutral-600">Connecté en tant que</p>
                <p className="font-bold text-lg">{user?.name}</p>
                <p className="text-sm text-neutral-500">{user?.phone}</p>
              </div>

              <Button
                onClick={() => {
                  setView('history');
                  setShowMenu(false);
                }}
                data-testid="view-history-btn"
                className="w-full justify-start"
                variant="ghost"
              >
                <History className="w-5 h-5 mr-2" />
                Historique
              </Button>

              <Button
                onClick={() => {
                  navigate('/commissions');
                  setShowMenu(false);
                }}
                data-testid="view-commissions-btn"
                className="w-full justify-start"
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
                className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                Déconnexion
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Sheet - Main Booking Interface */}
      {view === 'map' && (
        <div className="bottom-sheet" style={{ maxHeight: '65vh' }}>
          <div className="bottom-sheet-handle" />
          
          <div className="p-6 space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
                Où allez-vous ?
              </h2>
              <p className="text-neutral-600">Bonjour {user?.name}</p>
            </div>

            {/* Location Inputs */}
            <div className="space-y-3">
              <div className="relative">
                <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-500" />
                <Input
                  data-testid="pickup-input"
                  placeholder="Point de départ"
                  value={pickup?.name || ''}
                  onClick={() => {
                    setSelectingFor('pickup');
                    setSearchQuery('');
                  }}
                  readOnly
                  className="h-14 pl-12 rounded-xl shadow-md border-0 cursor-pointer"
                />
              </div>

              <div className="relative">
                <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-green-600" />
                <Input
                  data-testid="dropoff-input"
                  placeholder="Où allez-vous ?"
                  value={dropoff?.name || ''}
                  onClick={() => {
                    setSelectingFor('dropoff');
                    setSearchQuery('');
                  }}
                  readOnly
                  className="h-14 pl-12 rounded-xl shadow-md border-0 cursor-pointer"
                />
              </div>
            </div>

            {/* Search for location */}
            {selectingFor && (
              <div className="space-y-2">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
                  <Input
                    data-testid="location-search-input"
                    placeholder="Rechercher un lieu..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-12 pl-12 rounded-xl"
                    autoFocus
                  />
                </div>

                <div className="max-h-48 overflow-y-auto space-y-1">
                  {(searchQuery ? filteredLocations : POPULAR_LOCATIONS).map((location, index) => (
                    <button
                      key={index}
                      data-testid={`location-option-${index}`}
                      onClick={() => handleSelectLocation(location)}
                      className="w-full p-3 text-left hover:bg-neutral-50 rounded-lg transition-colors"
                    >
                      <p className="font-semibold">{location.name}</p>
                      <p className="text-sm text-neutral-500">{location.address}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Price Estimate & Payment */}
            {estimatedPrice && !selectingFor && (
              <div className="space-y-4 pt-4 border-t">
                <div className="flex items-center justify-between">
                  <span className="text-neutral-600">Prix estimé</span>
                  <span className="text-2xl font-bold" style={{ fontFamily: 'Manrope, sans-serif' }}>
                    {estimatedPrice.toLocaleString()} FCFA
                  </span>
                </div>

                {/* Payment Method Selection */}
                <div>
                  <p className="text-sm font-medium text-neutral-700 mb-2">Mode de paiement</p>
                  <div className="grid grid-cols-2 gap-2">
                    {paymentMethods.map((method) => (
                      <button
                        key={method.id}
                        data-testid={`payment-${method.id}-btn`}
                        onClick={() => setSelectedPayment(method.id)}
                        className={`p-3 rounded-xl text-white font-semibold text-sm relative ${
                          method.color
                        } ${selectedPayment === method.id ? 'ring-4 ring-neutral-900 ring-offset-2' : ''}`}
                      >
                        {method.name}
                        {selectedPayment === method.id && (
                          <Check className="absolute top-2 right-2 w-4 h-4" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <Button
                  onClick={handleBookRide}
                  data-testid="book-ride-btn"
                  className="w-full h-14 text-lg font-bold rounded-full bg-neutral-900 hover:bg-neutral-800 text-white"
                >
                  Réserver la course
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* History View */}
      {view === 'history' && (
        <div className="bottom-sheet" style={{ maxHeight: '80vh' }}>
          <div className="bottom-sheet-handle" />
          
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold" style={{ fontFamily: 'Manrope, sans-serif' }}>
                Historique
              </h2>
              <button onClick={() => setView('map')} data-testid="back-to-map-btn">
                <ArrowLeft className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-3">
              {myRides.length === 0 ? (
                <p className="text-center text-neutral-500 py-8">Aucune course pour le moment</p>
              ) : (
                myRides.map((ride) => (
                  <div
                    key={ride.id}
                    data-testid={`ride-${ride.id}`}
                    onClick={() => navigate(`/ride/${ride.id}`)}
                    className="ride-card p-4 bg-white border border-neutral-200 rounded-xl cursor-pointer"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <p className="font-semibold">{ride.pickup_location.address || ride.pickup_location.name}</p>
                        <p className="text-sm text-neutral-600">
                          → {ride.dropoff_location.address || ride.dropoff_location.name}
                        </p>
                      </div>
                      {getStatusBadge(ride.status)}
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-neutral-500">
                        {new Date(ride.created_at).toLocaleDateString('fr-FR')}
                      </span>
                      <span className="font-bold">{ride.price.toLocaleString()} FCFA</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PassengerDashboard;