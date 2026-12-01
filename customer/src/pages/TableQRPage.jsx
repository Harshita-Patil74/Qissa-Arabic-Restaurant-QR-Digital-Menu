import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useMenu } from '../context/MenuContext';
import { getTableDetails } from '../services/api';
import { Utensils, AlertCircle, ArrowRight, Phone } from 'lucide-react';
import { Header } from '../components/layout/Header';
import { RestaurantFooter } from '../components/layout/RestaurantFooter';

export const TableQRPage = () => {
  const { qrToken } = useParams();
  const navigate = useNavigate();
  const { setCurrentTable, setTableSessionToken, restaurant } = useMenu();

  const [validating, setValidating] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const validateToken = async () => {
      try {
        setValidating(true);
        const table = await getTableDetails(qrToken);
        setCurrentTable(table);
        // Persist table in sessionStorage in case customer refreshes
        sessionStorage.setItem('qissa_active_table', JSON.stringify(table));
        if (table.sessionToken) {
          sessionStorage.setItem('qissa_table_session_token', table.sessionToken);
          setTableSessionToken(table.sessionToken);
        }
        // Redirect to menu page with table active
        navigate('/menu', { replace: true });
      } catch (err) {
        console.error('QR Validation failed:', err);
        setError(
          err.response?.data?.message ||
            'This table QR code is invalid or has expired. Please ask your server for assistance.'
        );
      } finally {
        setValidating(false);
      }
    };

    if (qrToken) {
      validateToken();
    }
  }, [qrToken, setCurrentTable, navigate]);

  return (
    <div className="min-h-screen flex flex-col bg-[#322c29]">
      <Header solid />
      <div className="flex-1 bg-pattern pt-20 sm:pt-24 px-4 sm:px-6 lg:px-8">
        {validating ? (
          <div className="flex flex-col items-center justify-center p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-gold-gradient/10 border border-gold/20 flex items-center justify-center mb-6 animate-pulse">
              <Utensils className="w-8 h-8 text-gold" />
            </div>
            <h2 className="font-serif text-2xl font-bold text-heading mb-2">Connecting to Your Table...</h2>
            <p className="text-sm text-body">Validating QR token and loading digital menu.</p>
          </div>
        ) : (
          <div className="max-w-md mx-auto">
            <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8" />
            </div>
            <h2 className="font-serif text-2xl font-bold text-heading mb-2">Table Not Found</h2>
            <p className="text-xs sm:text-sm text-body leading-relaxed mb-6">{error}</p>

            <div className="space-y-3">
              <button
                onClick={() => navigate('/menu')}
                className="w-full py-3 px-4 rounded-full bg-gold-gradient hover:bg-gold-gradient-hover text-white text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-2"
              >
                <span>Browse General Menu</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href={`tel:${restaurant?.phone || '+919876543210'}`}
                className="w-full py-3 px-4 rounded-full bg-card/50 hover:bg-border text-heading text-xs font-bold uppercase tracking-wider border border-border transition-colors flex items-center justify-center gap-2"
              >
                <Phone className="w-4 h-4 text-gold" />
                <span>Call Restaurant Staff</span>
              </a>
            </div>
          </div>
        )}
      </div>
      <RestaurantFooter />
    </div>
  );
};
