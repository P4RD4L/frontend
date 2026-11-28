import React from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import moment from 'moment';

interface PriceHistoryData {
  price: number;
  market: string;
  created_at: string;
  productRelName?: string;
  brandRelName?: string;
}

interface PriceHistoryModalProps {
  open: boolean;
  onClose: () => void;
  productId: string | undefined;
  productName?: string;
  productRelName?: string;
  brand?: string;
  brandRelName?: string;
}

// Categorical color palette for markets (colorblind-safe, validated)
const MARKET_COLORS = [
  '#006BA4', // Blue
  '#E3120B', // Red
  '#009B77', // Green
  '#E37222', // Orange
  '#6B4E9E', // Purple
  '#D45E8D', // Pink
  '#00A3E0', // Light Blue
  '#7D7D7D', // Gray
];

const PriceHistoryModal: React.FC<PriceHistoryModalProps> = ({
  open,
  onClose,
  productId,
  productName,
  productRelName,
  brandRelName
}) => {
  const [priceHistory, setPriceHistory] = React.useState<PriceHistoryData[]>([]);
  const [loading, setLoading] = React.useState(false);

  const displayName = productName ?? `${productRelName ?? ''} ${brandRelName ?? ''}`.trim() ?? productId;

  // Handle ESC key to close modal
  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (open) {
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  React.useEffect(() => {
    if (open && productId) {
      fetchPriceHistory();
    }
  }, [open, productId]);

  const fetchPriceHistory = async () => {
    if (!productId) {
      setPriceHistory([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { api } = await import('../service/api');
      const response = await api.get("/price/history", {
        params: { productId }
      });
      setPriceHistory(response.data);
    } catch (error) {
      console.error('Erro ao buscar histórico de preços:', error);
      setPriceHistory([]);
    } finally {
      setLoading(false);
    }
  };

  // Preparar dados para o gráfico - agrupar por data e mercado
  // Cada linha do chartData tem: date, market1_price, market2_price, etc.
  const chartData = React.useMemo(() => {
    // Agrupar por data (YYYY-MM-DD) e mercado
    const groupedByDate = new Map<string, Map<string, { price: number; fullDate: string }>>();

    priceHistory.forEach((item) => {
      const dateKey = moment(item.created_at).format('YYYY-MM-DD');
      const displayDate = moment(item.created_at).format('DD/MM/YYYY');
      const fullDate = moment(item.created_at).format('DD/MM/YYYY HH:mm');

      if (!groupedByDate.has(dateKey)) {
        groupedByDate.set(dateKey, new Map());
      }
      groupedByDate.get(dateKey)!.set(item.market, { price: item.price, fullDate });
    });

    // Obter todos os mercados únicos ordenados
    const markets = Array.from(new Set(priceHistory.map(p => p.market))).sort();

    // Converter para array de objetos para o Recharts
    return Array.from(groupedByDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dateKey, marketMap]) => {
        const displayDate = moment(dateKey).format('DD/MM/YYYY');
        const row: Record<string, unknown> = { date: displayDate };

        markets.forEach((market) => {
          const data = marketMap.get(market);
          if (data) {
            row[market] = data.price;
            row[`${market}_fullDate`] = data.fullDate;
          }
        });

        return row;
      });
  }, [priceHistory]);

  // Obter mercados únicos para o Legend e Lines
  const markets = React.useMemo(() => {
    return Array.from(new Set(priceHistory.map(p => p.market))).sort();
  }, [priceHistory]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 flex justify-center items-center bg-black/60 z-50" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-3xl max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-gray-800">
            Histórico de Preços - {displayName}
          </h2>
          <button
            className="absolute top-4 right-4 py-1 px-3 border border-gray-300 rounded-md text-gray-500 bg-white hover:bg-gray-50 hover:text-gray-700"
            onClick={onClose}
          >
            X
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-3 border-blue-500 border-t-transparent"></div>
            <span className="ml-3 text-gray-600">Carregando histórico...</span>
          </div>
        ) : priceHistory.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            Nenhum histórico de preços encontrado para este produto.
          </div>
        ) : (
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12, fill: '#6b7280' }}
                  axisLine={{ stroke: '#e5e7eb' }}
                  tickLine={{ stroke: '#e5e7eb' }}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#6b7280' }}
                  axisLine={{ stroke: '#e5e7eb' }}
                  tickLine={{ stroke: '#e5e7eb' }}
                  tickFormatter={(value) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                  }}
                  labelFormatter={(label) => `Data: ${label}`}
                  formatter={(value: number | string | undefined, name: string) => {
                    const marketName = name.replace('_fullDate', '');
                    if (name.endsWith('_fullDate')) {
                      return [`Data: ${value}`, ''];
                    }
                    return [
                      typeof value === 'number'
                        ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
                        : '—',
                      marketName
                    ];
                  }}
                />
                <Legend
                  wrapperStyle={{ paddingTop: '20px' }}
                  formatter={(value: string) => [value, '']}
                />
                {markets.map((market, index) => (
                  <Line
                    key={market}
                    type="monotone"
                    dataKey={market}
                    stroke={MARKET_COLORS[index % MARKET_COLORS.length]}
                    strokeWidth={2}
                    dot={{
                      r: 5,
                      strokeWidth: 2,
                      fill: MARKET_COLORS[index % MARKET_COLORS.length],
                      stroke: '#fff'
                    }}
                    activeDot={{ r: 7, strokeWidth: 2 }}
                    name={market}
                    connectNulls={true}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Tabela de histórico detalhado */}
        <div className="mt-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-3">Detalhes do Histórico</h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-2 text-left border-b border-gray-200 font-medium text-gray-700">Data</th>
                  <th className="px-4 py-2 text-left border-b border-gray-200 font-medium text-gray-700">Mercado</th>
                  <th className="px-4 py-2 text-right border-b border-gray-200 font-medium text-gray-700">Preço</th>
                </tr>
              </thead>
              <tbody>
                {priceHistory.slice().reverse().map((item, index) => (
                  <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-4 py-2 border-b border-gray-100 text-gray-700">
                      {moment(item.created_at).format('DD/MM/YYYY HH:mm')}
                    </td>
                    <td className="px-4 py-2 border-b border-gray-100 text-gray-700 font-medium">
                      {item.market}
                    </td>
                    <td className="px-4 py-2 border-b border-gray-100 text-right text-gray-700 font-semibold">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.price)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PriceHistoryModal;