import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Disc,
  FileAudio,
  Radio,
  Receipt,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import type { ReleaseFormat } from '../types';

const FormatBadge: React.FC<{ format: ReleaseFormat }> = ({ format }) => (
  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#121212] border border-[#2C2C2C] text-[10px] font-mono uppercase text-[#D0CBC3]">
    {format === 'vinyl' && <Disc className="w-3 h-3 text-[#F28C45]" />}
    {format === 'cassette' && <Radio className="w-3 h-3 text-amber-400" />}
    {format === 'digital' && <FileAudio className="w-3 h-3 text-emerald-400" />}
    <span>{format}</span>
  </span>
);

export const OrdersPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const { orders, reloadOrders } = useStore();
  const [loadingOrders, setLoadingOrders] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const load = async () => {
      setLoadingOrders(true);
      try {
        await reloadOrders();
      } finally {
        if (active) setLoadingOrders(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [user, reloadOrders]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#111111] text-[#F5F1EA] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#2C2C2C] border-t-[#F28C45] rounded-full animate-spin mx-auto" />
          <p className="text-xs font-mono text-[#A5A5A5]">Loading purchase history...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  const totalSpent = orders.reduce((sum, order) => sum + (order.totalAmount || 0), 0);

  return (
    <div className="min-h-screen bg-[#111111] text-[#F5F1EA] pb-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#242424] pb-5">
          <div className="space-y-1">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Catalogue</span>
            </Link>
            <h1 className="font-serif text-3xl font-bold text-[#F5F1EA] flex items-center gap-3">
              <Receipt className="w-7 h-7 text-[#F28C45]" />
              <span>Purchase History</span>
            </h1>
            <p className="text-xs text-[#A5A5A5]">
              Simulated direct-to-artist receipts and release acquisitions for your account.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
            <span className="px-3 py-1.5 rounded-lg bg-[#181818] border border-[#2C2C2C] text-[#A5A5A5]">
              {orders.length} {orders.length === 1 ? 'order' : 'orders'}
            </span>
            <span className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-400">
              ${totalSpent.toFixed(2)} simulated support
            </span>
            <Link
              to="/collection"
              className="px-3.5 py-1.5 rounded-lg bg-[#222222] hover:bg-[#2A2A2A] border border-[#333333] text-[#F5F1EA] transition-colors"
            >
              My Collection
            </Link>
          </div>
        </div>

        {/* Simulated Disclaimer */}
        <div className="rounded-xl bg-[#1A1612] border border-[#F28C45]/25 px-4 py-2.5 flex items-center gap-2.5 text-[11px] font-mono text-[#F28C45]">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>All orders shown below are simulated demo transactions. No real charges occurred.</span>
        </div>

        {loadingOrders && orders.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-7 h-7 border-2 border-[#2C2C2C] border-t-[#F28C45] rounded-full animate-spin mx-auto" />
            <p className="text-xs font-mono text-[#A5A5A5]">Fetching your orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="py-16 px-6 text-center rounded-2xl bg-[#161616] border border-[#262626] max-w-lg mx-auto space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#222222] text-[#F28C45] flex items-center justify-center mx-auto">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-serif text-xl font-semibold text-[#F5F1EA]">
                No orders yet
              </h2>
              <p className="text-xs text-[#A5A5A5]">
                Once you complete a simulated checkout, your order receipts will appear here.
              </p>
            </div>
            <Link
              to="/"
              className="inline-block px-5 py-2.5 rounded-full bg-[#F28C45] hover:bg-[#E07B34] text-[#111111] font-semibold text-xs transition-colors"
            >
              Discover Releases
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {orders.map((order) => (
              <article
                key={order.id}
                className="rounded-2xl bg-[#181818] border border-[#262626] overflow-hidden"
              >
                {/* Order Header */}
                <div className="px-5 py-4 bg-[#141414] border-b border-[#242424] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <div>
                      <span className="text-[10px] font-mono uppercase text-[#6B6B6B] block">
                        Order Number
                      </span>
                      <span className="font-mono text-sm font-semibold text-[#F5F1EA]">
                        {order.orderNumber}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono uppercase text-[#6B6B6B] block">
                        Date
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#D0CBC3]">
                        <Calendar className="w-3.5 h-3.5 text-[#A5A5A5]" />
                        {new Date(order.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono uppercase text-[#6B6B6B] block">
                        Status
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-mono text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          {order.status === 'simulated_completed'
                            ? 'Simulated Completed'
                            : order.status}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] font-mono uppercase text-[#6B6B6B] block">
                      Total Paid
                    </span>
                    <span className="font-mono text-base font-bold text-[#F28C45]">
                      ${order.totalAmount.toFixed(2)} {order.currency}
                    </span>
                  </div>
                </div>

                {/* Order Line Items */}
                <div className="divide-y divide-[#222222]">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="px-5 py-3.5 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <Link
                          to={`/album/${item.albumId}`}
                          className="w-12 h-12 rounded-lg overflow-hidden border border-[#2E2E2E] bg-[#121212] shrink-0"
                        >
                          {item.coverUrl && (
                            <img
                              src={item.coverUrl}
                              alt={item.albumTitle}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </Link>
                        <div className="min-w-0">
                          <Link
                            to={`/album/${item.albumId}`}
                            className="font-serif text-sm font-semibold text-[#F5F1EA] hover:text-[#F28C45] transition-colors block truncate"
                          >
                            {item.albumTitle}
                          </Link>
                          <p className="text-xs text-[#A5A5A5] truncate">
                            {item.artistName}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <FormatBadge format={item.format} />
                            <span className="text-[11px] font-mono text-[#6B6B6B]">
                              Qty {item.quantity} · ${item.unitPrice.toFixed(2)} each
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="font-mono text-sm font-semibold text-[#F5F1EA] shrink-0">
                        ${(item.unitPrice * item.quantity).toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
