import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import MapComponent from '@/components/MapComponent';
import { getRide, updateRide } from '@/utils/api';
import { generateRoutePoints } from '@/utils/mockData';
import { ArrowLeft, Phone, Navigation, CheckCircle2 } from 'lucide-react';

const RideTracking = () => {
  const { rideId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [ride, setRide] = useState(null);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [routePoints, setRoutePoints] = useState([]);
  const [progressIndex, setProgressIndex] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadRide();
  }, [rideId]);

  // Simulate car movement
  useEffect(() => {
    if (ride && ride.status === 'in_progress' && routePoints.length > 0) {
      const interval = setInterval(() => {
        setProgressIndex((prev) => {
          if (prev < routePoints.length - 1) {
            const newIndex = prev + 1;
            const newLocation = routePoints[newIndex];
            setCurrentLocation(newLocation);
            // Update backend with new location
            updateRide(rideId, { current_location: newLocation }).catch(console.error);
            return newIndex;
          }
          return prev;
        });
      }, 2000); // Move every 2 seconds

      return () => clearInterval(interval);
    }
  }, [ride, routePoints, rideId]);

  const loadRide = async () => {
    try {
      const response = await getRide(rideId);
      const rideData = response.data;
      setRide(rideData);

      // Generate route if not already done
      if (rideData.pickup_location && rideData.dropoff_location) {
        const points = generateRoutePoints(
          rideData.pickup_location,
          rideData.dropoff_location,
          30
        );
        setRoutePoints(points);

        // Set initial location
        if (rideData.current_location) {
          setCurrentLocation(rideData.current_location);
        } else if (rideData.status !== 'pending') {
          setCurrentLocation(points[0]);
        }
      }
    } catch (error) {
      toast.error('Erreur lors du chargement de la course');
      console.error(error);
    }
  };

  const handleUpdateStatus = async (newStatus) => {
    setLoading(true);
    try {
      const response = await updateRide(rideId, { status: newStatus });
      setRide(response.data);
      
      const messages = {
        driver_arriving: 'En route vers le passager',
        in_progress: 'Course démarrée',
        completed: 'Course terminée',
      };
      
      toast.success(messages[newStatus] || 'Statut mis à jour');

      if (newStatus === 'completed') {
        // Redirect to rating page
        setTimeout(() => {
          navigate(`/rate/${rideId}`);
        }, 1500);
      }
    } catch (error) {
      toast.error('Erreur lors de la mise à jour');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRide = async () => {
    if (window.confirm('Êtes-vous sûr de vouloir annuler cette course ?')) {
      try {
        await updateRide(rideId, { status: 'cancelled' });
        toast.success('Course annulée');
        navigate(user?.user_type === 'driver' ? '/driver' : '/passenger');
      } catch (error) {
        toast.error('Erreur lors de l\'annulation');
        console.error(error);
      }
    }
  };

  if (!ride) {
    return (
      <div className="h-screen flex items-center justify-center">
        <p className="text-neutral-600">Chargement...</p>
      </div>
    );
  }

  const isDriver = user?.user_type === 'driver';
  const otherUser = isDriver
    ? { name: ride.passenger_name, phone: ride.passenger_phone }
    : { name: ride.driver_name, phone: ride.driver_phone };

  const getStatusInfo = () => {
    const info = {
      pending: {
        title: 'Recherche d\'un chauffeur...',
        message: 'Nous recherchons un chauffeur disponible',
        color: 'bg-amber-100 text-amber-900',
      },
      accepted: {
        title: 'Chauffeur trouvé !',
        message: 'Le chauffeur a accepté votre course',
        color: 'bg-blue-100 text-blue-900',
      },
      driver_arriving: {
        title: 'Chauffeur en route',
        message: 'Le chauffeur se dirige vers vous',
        color: 'bg-blue-100 text-blue-900',
      },
      in_progress: {
        title: 'Course en cours',
        message: 'Vous êtes en route vers votre destination',
        color: 'bg-purple-100 text-purple-900',
      },
      completed: {
        title: 'Course terminée',
        message: 'Merci d\'avoir utilisé MOOv',
        color: 'bg-green-100 text-green-900',
      },
      cancelled: {
        title: 'Course annulée',
        message: 'Cette course a été annulée',
        color: 'bg-red-100 text-red-900',
      },
    };
    return info[ride.status] || info.pending;
  };

  const statusInfo = getStatusInfo();

  return (
    <div className="h-screen w-full relative overflow-hidden">
      {/* Map */}
      <MapComponent
        center={currentLocation || ride.pickup_location}
        zoom={14}
        pickup={ride.pickup_location}
        dropoff={ride.dropoff_location}
        currentLocation={currentLocation}
        route={routePoints}
      />

      {/* Back Button */}
      <button
        onClick={() => navigate(isDriver ? '/driver' : '/passenger')}
        data-testid="back-btn"
        className="floating-btn top-6 left-6 bg-white text-neutral-900"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>

      {/* Bottom Sheet */}
      <div className="bottom-sheet" style={{ maxHeight: '60vh' }}>
        <div className="bottom-sheet-handle" />
        
        <div className="p-6 space-y-6">
          {/* Status Banner */}
          <div className={`p-4 rounded-xl ${statusInfo.color}`}>
            <h3 className="font-bold text-lg mb-1" style={{ fontFamily: 'Manrope, sans-serif' }}>
              {statusInfo.title}
            </h3>
            <p className="text-sm">{statusInfo.message}</p>
          </div>

          {/* Route Info */}
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-3 h-3 rounded-full bg-blue-500 mt-1.5" />
              <div className="flex-1">
                <p className="text-sm text-neutral-600">Départ</p>
                <p className="font-semibold">
                  {ride.pickup_location.name || ride.pickup_location.address}
                </p>
              </div>
            </div>
            <div className="border-l-2 border-dashed border-neutral-300 ml-1.5 h-6" />
            <div className="flex items-start gap-3">
              <div className="w-3 h-3 rounded-full bg-green-600 mt-1.5" />
              <div className="flex-1">
                <p className="text-sm text-neutral-600">Destination</p>
                <p className="font-semibold">
                  {ride.dropoff_location.name || ride.dropoff_location.address}
                </p>
              </div>
            </div>
          </div>

          {/* Other User Info */}
          {otherUser.name && (
            <div className="p-4 bg-neutral-50 rounded-xl flex items-center justify-between">
              <div>
                <p className="text-sm text-neutral-600">
                  {isDriver ? 'Passager' : 'Chauffeur'}
                </p>
                <p className="font-bold text-lg">{otherUser.name}</p>
                {ride.driver_id && !isDriver && (
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-yellow-500">⭐</span>
                    <span className="font-semibold">5.0</span>
                  </div>
                )}
              </div>
              {otherUser.phone && (
                <a
                  href={`tel:${otherUser.phone}`}
                  data-testid="call-btn"
                  className="w-12 h-12 rounded-full bg-green-600 flex items-center justify-center text-white hover:bg-green-700 transition-colors"
                >
                  <Phone className="w-5 h-5" />
                </a>
              )}
            </div>
          )}

          {/* Price */}
          <div className="flex items-center justify-between p-4 border-t border-b">
            <span className="text-neutral-600">Montant</span>
            <span className="text-2xl font-bold" style={{ fontFamily: 'Manrope, sans-serif' }}>
              {ride.price.toLocaleString()} FCFA
            </span>
          </div>

          {/* Driver Actions */}
          {isDriver && ride.status !== 'completed' && ride.status !== 'cancelled' && (
            <div className="space-y-2">
              {ride.status === 'accepted' && (
                <Button
                  onClick={() => handleUpdateStatus('driver_arriving')}
                  data-testid="start-arriving-btn"
                  disabled={loading}
                  className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-full"
                >
                  <Navigation className="w-5 h-5 mr-2" />
                  Démarrer la navigation
                </Button>
              )}
              {ride.status === 'driver_arriving' && (
                <Button
                  onClick={() => handleUpdateStatus('in_progress')}
                  data-testid="start-ride-btn"
                  disabled={loading}
                  className="w-full h-12 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-full"
                >
                  Passager à bord - Démarrer
                </Button>
              )}
              {ride.status === 'in_progress' && (
                <Button
                  onClick={() => handleUpdateStatus('completed')}
                  data-testid="complete-ride-btn"
                  disabled={loading}
                  className="w-full h-12 bg-green-600 hover:bg-green-700 text-white font-bold rounded-full"
                >
                  <CheckCircle2 className="w-5 h-5 mr-2" />
                  Terminer la course
                </Button>
              )}
            </div>
          )}

          {/* Cancel Button */}
          {ride.status !== 'completed' && ride.status !== 'cancelled' && (
            <Button
              onClick={handleCancelRide}
              data-testid="cancel-ride-btn"
              variant="ghost"
              className="w-full text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              Annuler la course
            </Button>
          )}

          {/* Completed - Rate Button */}
          {ride.status === 'completed' && (
            <Button
              onClick={() => navigate(`/rate/${rideId}`)}
              data-testid="rate-ride-btn"
              className="w-full h-12 bg-amber-400 hover:bg-amber-500 text-neutral-900 font-bold rounded-full"
            >
              Noter {isDriver ? 'le passager' : 'le chauffeur'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default RideTracking;