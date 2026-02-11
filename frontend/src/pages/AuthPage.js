import React, { useState } from 'react';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { sendOTP, verifyOTP, setAuthToken } from '@/utils/api';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const AuthPage = () => {
  const [step, setStep] = useState('phone'); // 'phone', 'otp', 'userInfo'
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [userType, setUserType] = useState('passenger');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSendOTP = async (e) => {
    e.preventDefault();
    if (!phone || phone.length < 8) {
      toast.error('Veuillez entrer un numéro valide');
      return;
    }

    setLoading(true);
    try {
      const response = await sendOTP(phone);
      toast.success(`Code OTP envoyé ! (Code: ${response.data.dev_otp})`);
      setStep('otp');
    } catch (error) {
      toast.error('Erreur lors de l\'envoi du code');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (otp.length !== 4) {
      toast.error('Veuillez entrer le code à 4 chiffres');
      return;
    }

    setLoading(true);
    try {
      const response = await verifyOTP(phone, otp, userType, name || undefined);
      
      if (response.data.token && response.data.user) {
        setAuthToken(response.data.token);
        login(response.data.token, response.data.user);
        toast.success(`Bienvenue ${response.data.user.name} !`);
        
        // Rediriger selon le type d'utilisateur
        if (response.data.user.user_type === 'driver') {
          navigate('/driver');
        } else {
          navigate('/passenger');
        }
      }
    } catch (error) {
      if (error.response?.status === 400 && error.response?.data?.detail?.includes('nom')) {
        // Nouvel utilisateur, demander le nom
        setStep('userInfo');
        toast.info('Veuillez compléter votre profil');
      } else {
        toast.error(error.response?.data?.detail || 'Code invalide');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteProfile = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Veuillez entrer votre nom');
      return;
    }
    // Réessayer la vérification avec le nom
    handleVerifyOTP();
  };

  return (
    <div className="min-h-screen hero-section flex items-center justify-center p-4">
      <div className="hero-content w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-2xl p-8 slide-up">
          {/* Logo */}
          <div className="text-center mb-8">
            <h1 className="text-5xl font-extrabold text-neutral-900 mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
              MOOv
            </h1>
            <p className="text-neutral-600">Votre transport à portée de main</p>
          </div>

          {/* Phone Step */}
          {step === 'phone' && (
            <form onSubmit={handleSendOTP} className="space-y-6">
              <div>
                <Label htmlFor="phone" className="text-neutral-700 font-medium">Numéro de téléphone</Label>
                <Input
                  id="phone"
                  data-testid="phone-input"
                  type="tel"
                  placeholder="77 123 45 67"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-2 h-12 text-lg"
                  required
                />
              </div>

              <div>
                <Label className="text-neutral-700 font-medium mb-3 block">Je suis...</Label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    data-testid="passenger-type-btn"
                    onClick={() => setUserType('passenger')}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      userType === 'passenger'
                        ? 'border-amber-400 bg-amber-50 text-amber-900'
                        : 'border-neutral-200 hover:border-neutral-300'
                    }`}
                  >
                    <div className="text-2xl mb-1">👤</div>
                    <div className="font-semibold">Passager</div>
                  </button>
                  <button
                    type="button"
                    data-testid="driver-type-btn"
                    onClick={() => setUserType('driver')}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      userType === 'driver'
                        ? 'border-amber-400 bg-amber-50 text-amber-900'
                        : 'border-neutral-200 hover:border-neutral-300'
                    }`}
                  >
                    <div className="text-2xl mb-1">🚕</div>
                    <div className="font-semibold">Chauffeur</div>
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                data-testid="send-otp-btn"
                disabled={loading}
                className="w-full h-12 text-lg font-bold rounded-full bg-neutral-900 hover:bg-neutral-800 text-white"
              >
                {loading ? 'Envoi...' : 'Recevoir le code'}
              </Button>
            </form>
          )}

          {/* OTP Step */}
          {step === 'otp' && (
            <div className="space-y-6">
              <div className="text-center">
                <p className="text-neutral-600 mb-4">
                  Code envoyé au <span className="font-semibold mono">{phone}</span>
                </p>
                <button
                  onClick={() => setStep('phone')}
                  className="text-sm text-amber-600 hover:text-amber-700 underline"
                >
                  Modifier le numéro
                </button>
              </div>

              <div className="flex justify-center">
                <InputOTP
                  maxLength={4}
                  value={otp}
                  onChange={setOtp}
                  data-testid="otp-input"
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} className="w-14 h-14 text-2xl" />
                    <InputOTPSlot index={1} className="w-14 h-14 text-2xl" />
                    <InputOTPSlot index={2} className="w-14 h-14 text-2xl" />
                    <InputOTPSlot index={3} className="w-14 h-14 text-2xl" />
                  </InputOTPGroup>
                </InputOTP>
              </div>

              <Button
                onClick={handleVerifyOTP}
                data-testid="verify-otp-btn"
                disabled={loading || otp.length !== 4}
                className="w-full h-12 text-lg font-bold rounded-full bg-neutral-900 hover:bg-neutral-800 text-white"
              >
                {loading ? 'Vérification...' : 'Valider'}
              </Button>
            </div>
          )}

          {/* User Info Step */}
          {step === 'userInfo' && (
            <form onSubmit={handleCompleteProfile} className="space-y-6">
              <div className="text-center mb-4">
                <p className="text-neutral-600">Dernière étape !</p>
              </div>

              <div>
                <Label htmlFor="name" className="text-neutral-700 font-medium">Votre nom complet</Label>
                <Input
                  id="name"
                  data-testid="name-input"
                  type="text"
                  placeholder="Amadou Diallo"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-2 h-12 text-lg"
                  required
                />
              </div>

              <Button
                type="submit"
                data-testid="complete-profile-btn"
                disabled={loading}
                className="w-full h-12 text-lg font-bold rounded-full bg-neutral-900 hover:bg-neutral-800 text-white"
              >
                {loading ? 'Création...' : 'Commencer'}
              </Button>
            </form>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-white text-sm mt-6">
          En continuant, vous acceptez nos conditions d'utilisation
        </p>
      </div>
    </div>
  );
};

export default AuthPage;