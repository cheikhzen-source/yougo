import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { api } from '@/utils/api';
import { ArrowLeft, TrendingUp, Wallet } from 'lucide-react';

const CommissionsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [commissions, setCommissions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCommissions();
  }, []);

  const loadCommissions = async () => {
    try {
      const response = await api.get('/commissions');
      setCommissions(response.data.commissions);
      setSummary(response.data.summary);
    } catch (error) {
      toast.error('Erreur lors du chargement des commissions');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-amber-400 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-neutral-600">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              data-testid="back-btn"
              className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:bg-neutral-100 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-3xl font-bold" style={{ fontFamily: 'Manrope, sans-serif' }}>
                Commissions MOOv
              </h1>
              <p className="text-neutral-600">Gestion des revenus de plateforme</p>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        {summary && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-neutral-200">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-neutral-600">Total commissions</p>
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
              <p className="text-3xl font-bold text-neutral-900" style={{ fontFamily: 'Manrope, sans-serif' }}>
                {summary.total_all.toLocaleString()} FCFA
              </p>
              <p className="text-xs text-neutral-500 mt-1">{summary.commission_rate}% par course</p>
            </div>

            <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 shadow-sm text-white">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-blue-100">Wave</p>
                <Wallet className="w-5 h-5" />
              </div>
              <p className="text-3xl font-bold" style={{ fontFamily: 'Manrope, sans-serif' }}>
                {summary.total_wave.toLocaleString()} FCFA
              </p>
              <p className="text-xs text-blue-100 mt-1">{summary.recipient_phone_wave}</p>
            </div>

            <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 shadow-sm text-white">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-orange-100">Orange Money</p>
                <Wallet className="w-5 h-5" />
              </div>
              <p className="text-3xl font-bold" style={{ fontFamily: 'Manrope, sans-serif' }}>
                {summary.total_orange_money.toLocaleString()} FCFA
              </p>
              <p className="text-xs text-orange-100 mt-1">{summary.recipient_phone_orange}</p>
            </div>

            <div className="bg-amber-400 rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-amber-900">En attente</p>
                <span className="w-8 h-8 bg-amber-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                  {summary.total_commissions}
                </span>
              </div>
              <p className="text-3xl font-bold text-amber-900" style={{ fontFamily: 'Manrope, sans-serif' }}>
                {summary.total_pending.toLocaleString()} FCFA
              </p>
              <p className="text-xs text-amber-800 mt-1">Paiements à traiter</p>
            </div>
          </div>
        )}

        {/* Commissions Table */}
        <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden">
          <div className="p-6 border-b border-neutral-200">
            <h2 className="text-xl font-bold" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Historique des commissions
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-neutral-50 border-b border-neutral-200">
                <tr>
                  <th className="text-left p-4 text-sm font-semibold text-neutral-700">Date</th>
                  <th className="text-left p-4 text-sm font-semibold text-neutral-700">Course ID</th>
                  <th className="text-left p-4 text-sm font-semibold text-neutral-700">Prix total</th>
                  <th className="text-left p-4 text-sm font-semibold text-neutral-700">Taux</th>
                  <th className="text-left p-4 text-sm font-semibold text-neutral-700">Commission</th>
                  <th className="text-left p-4 text-sm font-semibold text-neutral-700">Méthode</th>
                  <th className="text-left p-4 text-sm font-semibold text-neutral-700">Téléphone</th>
                  <th className="text-left p-4 text-sm font-semibold text-neutral-700">Statut</th>
                </tr>
              </thead>
              <tbody>
                {commissions.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center py-12 text-neutral-500">
                      Aucune commission pour le moment
                    </td>
                  </tr>
                ) : (
                  commissions.map((commission) => (
                    <tr
                      key={commission.id}
                      data-testid={`commission-${commission.id}`}
                      className="border-b border-neutral-100 hover:bg-neutral-50 transition-colors"
                    >
                      <td className="p-4 text-sm text-neutral-600">
                        {formatDate(commission.created_at)}
                      </td>
                      <td className="p-4 text-sm font-mono text-neutral-700">
                        {commission.ride_id.substring(0, 8)}...
                      </td>
                      <td className="p-4 text-sm font-semibold text-neutral-900">
                        {commission.total_ride_price.toLocaleString()} FCFA
                      </td>
                      <td className="p-4 text-sm text-neutral-600">
                        {(commission.commission_rate * 100).toFixed(0)}%
                      </td>
                      <td className="p-4 text-sm font-bold text-green-600">
                        {commission.amount.toLocaleString()} FCFA
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            commission.payment_method === 'wave'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-orange-100 text-orange-700'
                          }`}
                        >
                          {commission.payment_method === 'wave' ? 'Wave' : 'Orange Money'}
                        </span>
                      </td>
                      <td className="p-4 text-sm font-mono text-neutral-700">
                        {commission.recipient_phone}
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            commission.status === 'pending'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-green-100 text-green-700'
                          }`}
                        >
                          {commission.status === 'pending' ? 'En attente' : 'Payé'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Info Box */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <div className="flex gap-3">
            <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-white text-lg">ℹ</span>
            </div>
            <div className="flex-1">
              <p className="font-semibold text-blue-900 mb-1">À propos des commissions</p>
              <p className="text-sm text-blue-700">
                MOOv prélève une commission de {summary?.commission_rate}% sur chaque course terminée. 
                Les paiements Wave sont envoyés au {summary?.recipient_phone_wave} et les paiements 
                Orange Money au {summary?.recipient_phone_orange}.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CommissionsPage;
