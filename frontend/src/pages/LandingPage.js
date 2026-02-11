import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const LandingPage = () => {
  const navigate = useNavigate();
  const [hoveredFeature, setHoveredFeature] = useState(null);

  const features = [
    {
      icon: '⚡',
      title: 'Réservation Rapide',
      description: 'Trouvez un chauffeur en quelques secondes'
    },
    {
      icon: '📍',
      title: 'Suivi en Temps Réel',
      description: 'Suivez votre course sur la carte'
    },
    {
      icon: '💳',
      title: 'Paiements Flexibles',
      description: 'Wave, Orange Money, Freemoney & Cash'
    },
    {
      icon: '⭐',
      title: 'Chauffeurs Vérifiés',
      description: 'Des professionnels notés et sécurisés'
    }
  ];

  return (
    <div className="min-h-screen hero-section">
      <div className="hero-content min-h-screen flex flex-col">
        {/* Header */}
        <header className="w-full p-6 flex justify-between items-center">
          <h1 className="text-4xl font-extrabold text-white" style={{ fontFamily: 'Manrope, sans-serif' }}>
            MOOv
          </h1>
          <Button
            onClick={() => navigate('/auth')}
            data-testid="login-btn"
            className="bg-white text-neutral-900 hover:bg-neutral-100 rounded-full px-6 h-11 font-semibold"
          >
            Connexion
          </Button>
        </header>

        {/* Hero Content */}
        <div className="flex-1 flex items-center justify-center px-6">
          <div className="max-w-4xl w-full text-center space-y-8">
            <div className="space-y-4 fade-in">
              <h2 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-white leading-tight" style={{ fontFamily: 'Manrope, sans-serif' }}>
                Bougez à votre rythme
              </h2>
              <p className="text-xl sm:text-2xl text-white/90 max-w-2xl mx-auto">
                Le transport à la demande qui s'adapte à votre vie quotidienne
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-6">
              <Button
                onClick={() => navigate('/auth')}
                data-testid="get-started-btn"
                className="bg-amber-400 text-neutral-900 hover:bg-amber-500 rounded-full px-8 h-14 text-lg font-bold shadow-xl hover:shadow-2xl transition-all"
              >
                Commencer maintenant
              </Button>
              <Button
                onClick={() => navigate('/auth')}
                className="bg-white/20 backdrop-blur-sm text-white hover:bg-white/30 rounded-full px-8 h-14 text-lg font-semibold border-2 border-white/30"
              >
                Devenir chauffeur
              </Button>
            </div>
          </div>
        </div>

        {/* Features Grid */}
        <div className="w-full px-6 pb-12">
          <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {features.map((feature, index) => (
              <div
                key={index}
                data-testid={`feature-${index}`}
                onMouseEnter={() => setHoveredFeature(index)}
                onMouseLeave={() => setHoveredFeature(null)}
                className={`bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 transition-all duration-300 ${
                  hoveredFeature === index ? 'transform scale-105 bg-white/20' : ''
                }`}
              >
                <div className="text-4xl mb-3">{feature.icon}</div>
                <h3 className="text-white font-bold text-lg mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  {feature.title}
                </h3>
                <p className="text-white/80 text-sm">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LandingPage;