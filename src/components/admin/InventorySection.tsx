import React, { useState } from 'react';
import {
  Boxes,
  Search,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Plus,
  Edit3,
  Trash2,
  X,
  Save,
  PackageX
} from 'lucide-react';
import { MedicineProduct } from '../../types';
import {
  saveProductToFirestore,
  deleteProductFromFirestore,
  logAdminActivity
} from '../../lib/firestoreService';

interface InventorySectionProps {
  products: MedicineProduct[];
  onProductsUpdated?: () => void;
  onInventoryUpdated?: () => void;
}

const LOW_STOCK_THRESHOLD = 15;

export const InventorySection: React.FC<InventorySectionProps> = ({
  products,
  onProductsUpdated,
  onInventoryUpdated
}) => {
  const triggerRefresh = () => {
    if (onProductsUpdated) onProductsUpdated();
    if (onInventoryUpdated) onInventoryUpdated();
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'healthy' | 'low' | 'out'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Quick edit modal state
  const [editingProduct, setEditingProduct] = useState<MedicineProduct | null>(null);
  const [editStock, setEditStock] = useState<number>(0);
  const [editStrength, setEditStrength] = useState<string>('');
  const [editPrice, setEditPrice] = useState<number>(0);
  const [editInStock, setEditInStock] = useState<boolean>(true);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Delete confirmation modal state
  const [deleteCandidate, setDeleteCandidate] = useState<MedicineProduct | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const flashToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const getStatus = (p: MedicineProduct): 'HEALTHY' | 'LOW STOCK' | 'OUT OF STOCK' => {
    const qty = p.stockCount ?? 0;
    if (!p.inStock || qty <= 0) return 'OUT OF STOCK';
    if (qty <= LOW_STOCK_THRESHOLD) return 'LOW STOCK';
    return 'HEALTHY';
  };

  // Summary KPIs
  const totalUnits = products.reduce((sum, p) => sum + (p.inStock ? p.stockCount || 0 : 0), 0);
  const healthyCount = products.filter((p) => getStatus(p) === 'HEALTHY').length;
  const lowCount = products.filter((p) => getStatus(p) === 'LOW STOCK').length;
  const outCount = products.filter((p) => getStatus(p) === 'OUT OF STOCK').length;

  // 1-Click Quick Replenish (+20, +50, +100)
  const handleQuickReplenish = async (product: MedicineProduct, addUnits: number) => {
    setBusyId(product.id);
    const current = product.inStock ? product.stockCount || 0 : 0;
    const nextCount = current + addUnits;

    const updated: MedicineProduct = {
      ...product,
      stockCount: nextCount,
      inStock: true
    };

    const ok = await saveProductToFirestore(updated);
    if (ok) {
      await logAdminActivity(
        `Quick Replenish +${addUnits} units`,
        'Inventory',
        product.name,
        `Stock updated from ${product.stockCount ?? 0} to ${nextCount}`
      );
      flashToast(`Replenished ${product.name} (+${addUnits}) → ${nextCount} units (HEALTHY).`);
      triggerRefresh();
    }
    setBusyId(null);
  };

  // 1-Click Stock Out (immediately sets stockCount: 0, inStock: false)
  const handleStockOut = async (product: MedicineProduct) => {
    setBusyId(product.id);
    const updated: MedicineProduct = {
      ...product,
      stockCount: 0,
      inStock: false
    };

    const ok = await saveProductToFirestore(updated);
    if (ok) {
      await logAdminActivity(
        'Marked Out of Stock (1-Click)',
        'Inventory',
        product.name,
        'Stock set to 0 — shown as Out of Stock on live storefront'
      );
      flashToast(`${product.name} set to 0 units — now showing OUT OF STOCK on live store.`);
      triggerRefresh();
    }
    setBusyId(null);
  };

  const openEditModal = (product: MedicineProduct) => {
    setEditingProduct(product);
    setEditStock(product.stockCount ?? 0);
    setEditStrength(product.strength || '');
    setEditPrice(product.basePrice || 0);
    setEditInStock(product.inStock ?? true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setIsSavingEdit(true);

    const safeStock = Math.max(0, Number(editStock) || 0);
    const updated: MedicineProduct = {
      ...editingProduct,
      stockCount: safeStock,
      inStock: editInStock && safeStock > 0,
      strength: editStrength.trim() || editingProduct.strength,
      basePrice: Math.max(0, Number(editPrice) || 0)
    };

    const ok = await saveProductToFirestore(updated);
    if (ok) {
      await logAdminActivity(
        'Edited Inventory Record',
        'Inventory',
        updated.name,
        `Stock: ${updated.stockCount} | Strength: ${updated.strength} | Base: £${updated.basePrice.toFixed(2)}`
      );
      flashToast(`Saved inventory changes for ${updated.name}.`);
      setEditingProduct(null);
      triggerRefresh();
    }
    setIsSavingEdit(false);
  };

  const handleConfirmDelete = async () => {
    if (!deleteCandidate) return;
    setIsDeleting(true);
    const ok = await deleteProductFromFirestore(deleteCandidate.id);
    if (ok) {
      await logAdminActivity(
        'Deleted Product from Inventory',
        'Inventory',
        deleteCandidate.name,
        `Removed SKU: ${deleteCandidate.sku}`
      );
      flashToast(`Deleted ${deleteCandidate.name} from live catalog.`);
      setDeleteCandidate(null);
      triggerRefresh();
    }
    setIsDeleting(false);
  };

  // Search by medicine name, strength, category, genericName, or SKU
  const filteredProducts = products.filter((p) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesQuery =
      !q ||
      p.name?.toLowerCase().includes(q) ||
      p.strength?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q) ||
      p.genericName?.toLowerCase().includes(q) ||
      p.sku?.toLowerCase().includes(q);

    const st = getStatus(p);
    const matchesFilter =
      statusFilter === 'all' ||
      (statusFilter === 'healthy' && st === 'HEALTHY') ||
      (statusFilter === 'low' && st === 'LOW STOCK') ||
      (statusFilter === 'out' && st === 'OUT OF STOCK');

    return matchesQuery && matchesFilter;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#021811] border border-emerald-800/40 rounded-2xl p-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold text-white font-serif-heading">
              Inventory &amp; Stockroom Control
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-600/40 font-mono font-semibold">
              {totalUnits.toLocaleString()} Units Total
            </span>
          </div>
          <p className="text-xs text-emerald-400/80 mt-1">
            1-click Quick Replenish (+20 / +50 / +100), instant Stock Out, and real-time storefront availability sync.
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#021811] border border-emerald-800/40 rounded-2xl p-4">
          <div className="text-[11px] font-semibold text-emerald-400">Total Products</div>
          <div className="text-2xl font-bold text-white font-mono mt-1">{products.length}</div>
        </div>
        <div className="bg-[#021811] border border-emerald-700/50 rounded-2xl p-4">
          <div className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> HEALTHY
          </div>
          <div className="text-2xl font-bold text-emerald-300 font-mono mt-1">{healthyCount}</div>
        </div>
        <div className="bg-[#021811] border border-amber-700/40 rounded-2xl p-4">
          <div className="text-[11px] font-semibold text-amber-300 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> LOW STOCK
          </div>
          <div className="text-2xl font-bold text-amber-300 font-mono mt-1">{lowCount}</div>
        </div>
        <div className="bg-[#021811] border border-rose-700/40 rounded-2xl p-4">
          <div className="text-[11px] font-semibold text-rose-300 flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5" /> OUT OF STOCK
          </div>
          <div className="text-2xl font-bold text-rose-300 font-mono mt-1">{outCount}</div>
        </div>
      </div>

      {toastMsg && (
        <div className="bg-emerald-950/90 border border-emerald-500/60 rounded-xl p-3 flex items-center gap-2 text-xs text-emerald-200 shadow-md">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Search & Status Filters */}
      <div className="bg-[#021811] border border-emerald-800/40 rounded-2xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-lg">
          <Search className="w-4 h-4 text-emerald-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by medicine name, strength (e.g. 7.5mg, 200mg), or category..."
            className="w-full bg-[#01140e] border border-emerald-700/60 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-emerald-700 focus:outline-none focus:border-emerald-400"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {(
            [
              { id: 'all', label: `All (${products.length})` },
              { id: 'healthy', label: `HEALTHY (${healthyCount})` },
              { id: 'low', label: `LOW STOCK (${lowCount})` },
              { id: 'out', label: `OUT OF STOCK (${outCount})` }
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setStatusFilter(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                statusFilter === f.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#03261a] text-emerald-300/80 hover:text-white border border-emerald-800/50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-[#021811] border border-emerald-800/40 rounded-2xl overflow-hidden shadow-sm">
        {filteredProducts.length === 0 ? (
          <div className="py-16 text-center text-emerald-400/80 space-y-2">
            <Boxes className="w-10 h-10 text-emerald-700 mx-auto" />
            <div className="text-sm font-bold text-white">No matching inventory items</div>
            <p className="text-xs text-emerald-500/80">Try adjusting your search or status filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#01140e] border-b border-emerald-800/50 text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                  <th className="p-4">Medicine &amp; Strength</th>
                  <th className="p-4">Category</th>
                  <th className="p-4 text-center">Current Stock</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Quick Replenish &amp; Stock Out</th>
                  <th className="p-4 text-right">Edit / Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-900/40 text-emerald-100">
                {filteredProducts.map((product) => {
                  const status = getStatus(product);
                  const isBusy = busyId === product.id;

                  return (
                    <tr key={product.id} className="hover:bg-[#032117] transition-colors">
                      <td className="p-4">
                        <div className="font-bold text-white text-xs">{product.name}</div>
                        <div className="text-[10px] text-emerald-400/80">
                          {product.strength} • {product.genericName} •{' '}
                          <span className="font-mono text-emerald-300">{product.sku}</span>
                        </div>
                      </td>

                      <td className="p-4 text-emerald-200 font-medium whitespace-nowrap">
                        {product.category}
                      </td>

                      <td className="p-4 text-center">
                        <span className="font-mono font-extrabold text-sm text-white">
                          {product.inStock ? product.stockCount ?? 0 : 0}
                        </span>
                        <span className="text-[10px] text-emerald-400/70 block">units</span>
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-1 rounded-full tracking-wide ${
                            status === 'HEALTHY'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : status === 'LOW STOCK'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          }`}
                        >
                          {status === 'HEALTHY' && <CheckCircle2 className="w-3 h-3" />}
                          {status === 'LOW STOCK' && <AlertTriangle className="w-3 h-3" />}
                          {status === 'OUT OF STOCK' && <XCircle className="w-3 h-3" />}
                          <span>{status}</span>
                        </span>
                      </td>

                      {/* Quick Replenish (+20, +50, +100) & 1-Click Stock Out */}
                      <td className="p-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {[20, 50, 100].map((amt) => (
                            <button
                              key={amt}
                              onClick={() => handleQuickReplenish(product, amt)}
                              disabled={isBusy}
                              className="inline-flex items-center gap-0.5 px-2.5 py-1.5 rounded-lg bg-[#01140e] hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-700/60 font-mono font-bold text-[11px] transition-colors cursor-pointer disabled:opacity-40"
                              title={`Add +${amt} units immediately`}
                            >
                              <Plus className="w-3 h-3" />
                              <span>{amt}</span>
                            </button>
                          ))}

                          <button
                            onClick={() => handleStockOut(product)}
                            disabled={isBusy || status === 'OUT OF STOCK'}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-600 text-rose-200 hover:text-white border border-rose-700/60 font-bold text-[11px] transition-colors cursor-pointer disabled:opacity-40 ml-1"
                            title="1-click set stock to 0 (Out of Stock on live store)"
                          >
                            <PackageX className="w-3.5 h-3.5" />
                            <span>Stock Out</span>
                          </button>
                        </div>
                      </td>

                      {/* Edit / Delete */}
                      <td className="p-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openEditModal(product)}
                            className="p-1.5 rounded-lg bg-[#03261a] hover:bg-[#053625] text-emerald-300 hover:text-white border border-emerald-700/50 transition-colors cursor-pointer"
                            title="Edit Stock / Strength / Price"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteCandidate(product)}
                            className="p-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 hover:text-white border border-rose-800/40 transition-colors cursor-pointer"
                            title="Delete Product"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Inventory Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="bg-[#021811] border border-emerald-600/50 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-emerald-800/40 pb-3">
              <h3 className="text-sm font-bold text-white font-serif-heading">
                Edit Inventory — {editingProduct.name}
              </h3>
              <button
                onClick={() => setEditingProduct(null)}
                className="p-1 rounded-lg text-emerald-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-emerald-300 mb-1">Exact Stock Count (Units):</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={editStock}
                  onChange={(e) => setEditStock(parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white font-mono focus:outline-none focus:border-emerald-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-emerald-300 mb-1">Strength:</label>
                  <input
                    type="text"
                    value={editStrength}
                    onChange={(e) => setEditStrength(e.target.value)}
                    className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-emerald-300 mb-1">Base Price (£):</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={editPrice}
                    onChange={(e) => setEditPrice(parseFloat(e.target.value) || 0)}
                    className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white font-mono focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#01140e] border border-emerald-800/60 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editInStock}
                  onChange={(e) => setEditInStock(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-600 bg-[#021811] border-emerald-700"
                />
                <span className="text-white font-medium">Show as In Stock on storefront</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-emerald-800/40">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-3.5 py-2 rounded-xl bg-[#03261a] text-emerald-300 font-semibold border border-emerald-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSavingEdit ? 'Saving...' : 'Save'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="bg-[#021811] border border-rose-600/50 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-950/80 border border-rose-700/50 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Delete Product</h3>
                <p className="text-[11px] text-rose-300/80">Removes this medicine from the live catalog.</p>
              </div>
            </div>
            <p className="text-xs text-emerald-200/90 bg-[#01140e] p-3 rounded-xl border border-rose-900/40">
              Are you sure you want to permanently delete <strong className="text-white">{deleteCandidate.name}</strong>?
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setDeleteCandidate(null)}
                className="px-4 py-2 rounded-xl bg-[#03261a] text-emerald-300 text-xs font-semibold border border-emerald-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
