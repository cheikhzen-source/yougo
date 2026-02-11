import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { getRide, createRating } from '@/utils/api';
import { Star } from 'lucide-react';

const RatingPage = () => {
  const { rideId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [ride, setRide] = useState(null);
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadRide();
  }, [rideId]);

  const loadRide = async () => {
    try {
      const response = await getRide(rideId);
      const rideData = response.data;
      
      if (rideData.status !== 'completed') {
        toast.error('Cette course n\'est pas encore terminée');
        navigate(-1);
        return;
      }
      
      setRide(rideData);
    } catch (error) {
      toast.error('Erreur lors du chargement de la course');
      console.error(error);
      navigate(-1);
    }
  };

  const handleSubmitRating = async () => {
    if (rating === 0) {
      toast.error('Veuillez sélectionner une note');
      return;
    }

    setLoading(true);
    try {
      const isDriver = user?.user_type === 'driver';
      const toUserId = isDriver ? ride.passenger_id : ride.driver_id;

      await createRating({
        ride_id: rideId,
        to_user_id: toUserId,
        rating: rating,
        comment: comment.trim() || undefined,
      });

      toast.success('Merci pour votre avis !');
      
      // Redirect back to dashboard
      setTimeout(() => {
        navigate(isDriver ? '/driver' : '/passenger');
      }, 1000);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erreur lors de l\'envoi de la note');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    const isDriver = user?.user_type === 'driver';
    navigate(isDriver ? '/driver' : '/passenger');
  };

  if (!ride) {
    return (
      <div className="h-screen flex items-center justify-center">
        <p className="text-neutral-600">Chargement...</p>
      </div>
    );
  }

  const isDriver = user?.user_type === 'driver';
  const otherUserName = isDriver ? ride.passenger_name : ride.driver_name;

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-8 space-y-6 slide-up">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-4xl">✓</span>
          </div>
          <h1 className="text-3xl font-bold" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Course terminée !
          </h1>
          <p className="text-neutral-600">
            Comment était votre expérience avec {otherUserName} ?
          </p>
        </div>

        {/* Trip Summary */}
        <div className="p-4 bg-neutral-50 rounded-xl space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-neutral-600">De</span>
            <span className="font-semibold text-right">
              {ride.pickup_location.name || ride.pickup_location.address}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-neutral-600">À</span>
            <span className="font-semibold text-right">
              {ride.dropoff_location.name || ride.dropoff_location.address}
            </span>
          </div>
          <div className="flex justify-between text-sm pt-2 border-t">
            <span className="text-neutral-600">Montant</span>
            <span className="font-bold text-lg">{ride.price.toLocaleString()} FCFA</span>
          </div>
        </div>

        {/* Star Rating */}
        <div className="space-y-3">
          <label className="text-sm font-medium text-neutral-700 block text-center">
            Notez {isDriver ? 'le passager' : 'le chauffeur'}
          </label>
          <div className="flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                data-testid={`star-${star}`}
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoveredRating(star)}
                onMouseLeave={() => setHoveredRating(0)}
                className="transition-all transform hover:scale-110"
              >
                <Star
                  className={`w-12 h-12 ${
                    star <= (hoveredRating || rating)
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-neutral-300'
                  }`}
                />
              </button>
            ))}
          </div>
          {rating > 0 && (
            <p className="text-center text-sm font-medium">
              {rating === 5 && 'Excellent !'}
              {rating === 4 && 'Très bien'}
              {rating === 3 && 'Bien'}
              {rating === 2 && 'Moyen'}
              {rating === 1 && 'Peut mieux faire'}
            </p>
          )}
        </div>

        {/* Comment */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-neutral-700 block">
            Commentaire (optionnel)
          </label>
          <Textarea
            data-testid="comment-input"
            placeholder="Partagez votre expérience..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            className="resize-none"
          />
        </div>

        {/* Actions */}
        <div className="space-y-2 pt-2">
          <Button
            onClick={handleSubmitRating}
            data-testid="submit-rating-btn"
            disabled={loading || rating === 0}
            className="w-full h-12 text-lg font-bold rounded-full bg-neutral-900 hover:bg-neutral-800 text-white"
          >
            {loading ? 'Envoi...' : 'Envoyer'}
          </Button>
          <Button
            onClick={handleSkip}
            data-testid="skip-rating-btn"
            variant="ghost"
            className="w-full text-neutral-600 hover:text-neutral-700"
          >
            Passer
          </Button>
        </div>
      </div>
    </div>
  );
};

export default RatingPage;