import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Download, 
  FileText,
  X,
  ChevronUp,
  ChevronDown,
  AlertTriangle
} from 'lucide-react';
import { dispatchAPI } from '../services/api';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const riseIn = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0 },
};

const STATUS_OPTIONS = ['Pending', 'Packed', 'Dispatched', 'In Transit', 'Delivered', 'Returned'];
const PRIORITY_OPTIONS = ['High', 'Medium', 'Low'];
const STOCK_DEDUCT_STATUSES = new Set(['Dispatched', 'In Transit', 'Delivered']);

const Dispatches = () => {
  const [dispatches, setDispatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingDispatch, setEditingDispatch] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [modeFilter, setModeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [lowStockAlerts, setLowStockAlerts] = useState([]);
  const [stockCheck, setStockCheck] = useState(null);
  const [stockChecking, setStockChecking] = useState(false);
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState({
    client_name: '',
    product_name: '',
    quantity: '',
    unit_price: '',
    mode_of_transport: 'Road',
    destination: '',
    status: 'Pending',
    priority: 'Medium',
  });
  const [deleteModal, setDeleteModal] = useState({ show: false, id: null });

  useEffect(() => {
    fetchDispatches();
  }, [pagination.page, pagination.limit, searchQuery, modeFilter, statusFilter, priorityFilter, sortBy, sortOrder]);

  const fetchDispatches = async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        ...(searchQuery && { search: searchQuery }),
        ...(modeFilter && { mode: modeFilter }),
        ...(statusFilter && { status: statusFilter }),
        ...(priorityFilter && { priority: priorityFilter }),
        ...(sortBy && { sortBy }),
        ...(sortOrder && { sortOrder }),
      };
      
      const response = await dispatchAPI.getAll(params);
      setDispatches(response.data.dispatches);
      setPagination(prev => ({ ...prev, ...response.data.pagination }));
      fetchLowStockAlerts();
    } catch (error) {
      console.error('Error fetching dispatches:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLowStockAlerts = async () => {
    try {
      const response = await dispatchAPI.getLowStockAlerts();
      setLowStockAlerts(response.data.alerts || []);
    } catch (error) {
      console.error('Error fetching low-stock alerts:', error);
      setLowStockAlerts([]);
    }
  };

  useEffect(() => {
    if (!showModal || editingDispatch) {
      setStockCheck(null);
      setStockChecking(false);
      return;
    }

    const productName = formData.product_name?.trim();
    const quantityValue = Number(formData.quantity);

    if (!productName || !Number.isFinite(quantityValue) || quantityValue <= 0) {
      setStockCheck(null);
      setStockChecking(false);
      return;
    }

    if (!STOCK_DEDUCT_STATUSES.has(formData.status)) {
      setStockCheck(null);
      setStockChecking(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setStockChecking(true);
        const response = await dispatchAPI.checkInventory(productName, quantityValue);
        setStockCheck(response.data);
      } catch (error) {
        console.error('Error checking stock:', error);
        setStockCheck(null);
      } finally {
        setStockChecking(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [showModal, editingDispatch, formData.product_name, formData.quantity, formData.status]);

  const handleChange = (e) => {
    setFormError('');
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setFormError('');
      const quantityValue = Number(formData.quantity);
      if (!Number.isFinite(quantityValue) || quantityValue <= 0) {
        setFormError('Quantity must be a positive number.');
        return;
      }

      if (!editingDispatch && STOCK_DEDUCT_STATUSES.has(formData.status)) {
        const response = await dispatchAPI.checkInventory(formData.product_name.trim(), quantityValue);
        setStockCheck(response.data);
        if (response.data.status === 'insufficient') {
          setFormError(response.data.message || 'Insufficient stock to create this dispatch.');
          return;
        }
      }

      if (editingDispatch) {
        await dispatchAPI.update(editingDispatch.id, formData);
      } else {
        await dispatchAPI.create(formData);
      }
      setShowModal(false);
      setEditingDispatch(null);
      resetFormData();
      setStockCheck(null);
      fetchDispatches();
    } catch (error) {
      console.error('Error saving dispatch:', error);
      setFormError(error.response?.data?.message || error.message || 'Error saving dispatch.');
    }
  };

  const resetFormData = () => {
    setFormData({
      client_name: '',
      product_name: '',
      quantity: '',
      unit_price: '',
      mode_of_transport: 'Road',
      destination: '',
      status: 'Pending',
      priority: 'Medium',
    });
    setFormError('');
  };

  const handleEdit = (dispatch) => {
    setFormError('');
    setStockCheck(null);
    setEditingDispatch(dispatch);
    setFormData({
      client_name: dispatch.client_name || '',
      product_name: dispatch.product_name || '',
      quantity: dispatch.quantity || '',
      unit_price: dispatch.unit_price || '',
      mode_of_transport: dispatch.mode_of_transport || 'Road',
      destination: dispatch.destination || '',
      status: dispatch.status || 'Pending',
      priority: dispatch.priority || 'Medium',
    });
    setShowModal(true);
  };

  const handleDelete = (id) => {
    setDeleteModal({ show: true, id });
  };

  const confirmDelete = async () => {
    try {
      await dispatchAPI.delete(deleteModal.id);
      setDeleteModal({ show: false, id: null });
      fetchDispatches();
    } catch (error) {
      console.error('Error deleting dispatch:', error);
      alert('Error deleting dispatch: ' + error.message);
    }
  };

  const cancelDelete = () => {
    setDeleteModal({ show: false, id: null });
  };

  const handleSort = (column) => {
    let order = 'asc';
    if (sortBy === column) {
      order = sortOrder === 'asc' ? 'desc' : 'asc';
    }
    setSortBy(column);
    setSortOrder(order);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const generatePDF = (dispatch) => {
    const doc = new jsPDF();
    
    // Header
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.text('DISPATCH INVOICE', 105, 20, { align: 'center' });
    doc.setFontSize(10);
    doc.text('SwiftDispatch', 105, 30, { align: 'center' });
    
    // Invoice details
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.text(`Invoice #: ${dispatch.dispatch_number}`, 20, 55);
    doc.text(`Date: ${new Date(dispatch.created_at).toLocaleDateString()}`, 20, 62);
    
    // Client Details
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.text('Client Details', 20, 80);
    doc.setFont(undefined, 'normal');
    doc.setFontSize(11);
    doc.text(`Client Name: ${dispatch.client_name}`, 20, 90);
    
    // Product Details
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.text('Product Details', 20, 108);
    doc.setFont(undefined, 'normal');
    doc.setFontSize(11);
    doc.text(`Product Name: ${dispatch.product_name}`, 20, 118);
    doc.text(`Quantity: ${dispatch.quantity}`, 20, 126);
    doc.text(`Unit Price: $${dispatch.unit_price || 0}`, 20, 134);
    doc.text(`Total Price: $${dispatch.total_price || 0}`, 20, 142);
    
    // Shipping Details
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.text('Shipping Details', 20, 160);
    doc.setFont(undefined, 'normal');
    doc.setFontSize(11);
    doc.text(`Mode of Transport: ${dispatch.mode_of_transport}`, 20, 170);
    doc.text(`Destination: ${dispatch.destination}`, 20, 178);
    doc.text(`Dispatch Date: ${dispatch.dispatch_date ? new Date(dispatch.dispatch_date).toLocaleDateString() : 'N/A'}`, 20, 186);
    doc.text(`Priority: ${dispatch.priority || 'Medium'}`, 20, 194);
    
    // Notes
    if (dispatch.notes) {
      doc.setFontSize(14);
      doc.setFont(undefined, 'bold');
      doc.text('Notes', 20, 204);
      doc.setFont(undefined, 'normal');
      doc.setFontSize(10);
      doc.text(dispatch.notes.substring(0, 100), 20, 214);
    }
    
    // Status
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.text('Status', 120, 160);
    doc.setFont(undefined, 'normal');
    doc.setFontSize(11);
    
    const statusColors = {
      'Pending': [245, 158, 11],
      'Packed': [251, 146, 60],
      'Dispatched': [59, 130, 246],
      'In Transit': [99, 102, 241],
      'Delivered': [16, 185, 129],
      'Returned': [239, 68, 68],
    };
    const color = statusColors[dispatch.status] || [100, 100, 100];
    doc.setTextColor(...color);
    doc.text(dispatch.status, 120, 170);
    
    // Footer
    doc.setTextColor(100, 100, 100);
    doc.setFontSize(9);
    doc.text('Thank you for using SwiftDispatch!', 105, 280, { align: 'center' });
    
    doc.save(`invoice_${dispatch.dispatch_number}.pdf`);
  };

  const exportToCSV = () => {
    const headers = ['Dispatch Number', 'Client Name', 'Product Name', 'Quantity', 'Unit Price', 'Total Price', 'Mode', 'Destination', 'Priority', 'Status', 'Date'];
    const rows = dispatches.map(d => [
      d.dispatch_number,
      d.client_name,
      d.product_name,
      d.quantity,
      d.unit_price || 0,
      d.total_price || 0,
      d.mode_of_transport,
      d.destination,
      d.priority || 'Medium',
      d.status,
      new Date(d.created_at).toLocaleDateString()
    ]);

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `dispatches_export_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const getStatusColor = (status) => {
    const colors = {
      'Pending': 'bg-amber-100 text-amber-800',
      'Packed': 'bg-orange-100 text-orange-800',
      'Dispatched': 'bg-blue-100 text-blue-800',
      'In Transit': 'bg-indigo-100 text-indigo-800',
      'Delivered': 'bg-emerald-100 text-emerald-800',
      'Returned': 'bg-rose-100 text-rose-800',
    };
    return colors[status] || 'bg-slate-100 text-slate-800';
  };

  const getPriorityColor = (priority) => {
    const colors = {
      High: 'bg-rose-100 text-rose-800',
      Medium: 'bg-amber-100 text-amber-800',
      Low: 'bg-emerald-100 text-emerald-800',
    };
    return colors[priority] || 'bg-slate-100 text-slate-800';
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <motion.div
        variants={riseIn}
        initial="hidden"
        animate="show"
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 rounded-2xl border border-slate-200 bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-900 p-5 text-white"
      >
        <div>
          <h1 className="text-2xl font-bold text-white">Manage Shipments</h1>
          <p className="mt-1 text-slate-300">Create, view, and manage all your dispatches</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={exportToCSV}
            className="flex items-center space-x-2 px-4 py-2 bg-white/10 border border-white/20 rounded-lg hover:bg-white/20 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => {
              setEditingDispatch(null);
              resetFormData();
              setStockCheck(null);
              setShowModal(true);
            }}
            className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            <span>New Dispatch</span>
          </button>
        </div>
      </motion.div>

      {lowStockAlerts.length > 0 && (
        <motion.div
          variants={riseIn}
          initial="hidden"
          animate="show"
          transition={{ duration: 0.35, delay: 0.03 }}
          className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2"
        >
          <div className="flex items-center gap-2 text-amber-700">
            <AlertTriangle className="h-4 w-4" />
            <h3 className="text-sm font-semibold">Low stock: {lowStockAlerts.length} item(s)</h3>
            <p className="text-xs text-amber-800 truncate">
              {lowStockAlerts
                .slice(0, 3)
                .map((item) => `${item.product_name} (${item.available_stock})`)
                .join(', ')}
            </p>
          </div>
        </motion.div>
      )}

      {/* Filters */}
      <motion.div
        variants={riseIn}
        initial="hidden"
        animate="show"
        transition={{ duration: 0.35, delay: 0.05 }}
        className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm"
      >
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by client or product..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPagination(prev => ({ ...prev, page: 1 }));
                }}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          
          {/* Mode Filter */}
          <select
            value={modeFilter}
            onChange={(e) => {
              setModeFilter(e.target.value);
              setPagination(prev => ({ ...prev, page: 1 }));
            }}
            className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            <option value="">All Modes</option>
            <option value="Air">Air</option>
            <option value="Sea">Sea</option>
            <option value="Road">Road</option>
            <option value="Rail">Rail</option>
          </select>
          
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPagination(prev => ({ ...prev, page: 1 }));
            }}
            className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            <option value="">All Status</option>
            {STATUS_OPTIONS.map((statusOption) => (
              <option key={statusOption} value={statusOption}>{statusOption}</option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPagination(prev => ({ ...prev, page: 1 }));
            }}
            className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            <option value="">All Priority</option>
            {PRIORITY_OPTIONS.map((priorityOption) => (
              <option key={priorityOption} value={priorityOption}>{priorityOption}</option>
            ))}
          </select>
        </div>
      </motion.div>

      {/* Table */}
      <motion.div
        variants={riseIn}
        initial="hidden"
        animate="show"
        transition={{ duration: 0.35, delay: 0.1 }}
        className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th
                onClick={() => handleSort('dispatch_number')}
                className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider cursor-pointer"
              >
                ID {sortBy === 'dispatch_number' && (sortOrder === 'asc' ? <ChevronUp className="inline-block w-3 h-3" /> : <ChevronDown className="inline-block w-3 h-3" />)}
              </th>
              <th
                onClick={() => handleSort('client_name')}
                className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider cursor-pointer"
              >
                Client {sortBy === 'client_name' && (sortOrder === 'asc' ? <ChevronUp className="inline-block w-3 h-3" /> : <ChevronDown className="inline-block w-3 h-3" />)}
              </th>
              <th
                onClick={() => handleSort('product_name')}
                className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider cursor-pointer"
              >
                Product {sortBy === 'product_name' && (sortOrder === 'asc' ? <ChevronUp className="inline-block w-3 h-3" /> : <ChevronDown className="inline-block w-3 h-3" />)}
              </th>
              <th
                onClick={() => handleSort('quantity')}
                className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider cursor-pointer"
              >
                Qty {sortBy === 'quantity' && (sortOrder === 'asc' ? <ChevronUp className="inline-block w-3 h-3" /> : <ChevronDown className="inline-block w-3 h-3" />)}
              </th>
              <th
                onClick={() => handleSort('mode_of_transport')}
                className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider cursor-pointer"
              >
                Mode {sortBy === 'mode_of_transport' && (sortOrder === 'asc' ? <ChevronUp className="inline-block w-3 h-3" /> : <ChevronDown className="inline-block w-3 h-3" />)}
              </th>
              <th
                onClick={() => handleSort('destination')}
                className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider cursor-pointer"
              >
                Destination {sortBy === 'destination' && (sortOrder === 'asc' ? <ChevronUp className="inline-block w-3 h-3" /> : <ChevronDown className="inline-block w-3 h-3" />)}
              </th>
              <th
                onClick={() => handleSort('status')}
                className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider cursor-pointer"
              >
                Status {sortBy === 'status' && (sortOrder === 'asc' ? <ChevronUp className="inline-block w-3 h-3" /> : <ChevronDown className="inline-block w-3 h-3" />)}
              </th>
              <th
                onClick={() => handleSort('priority')}
                className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider cursor-pointer"
              >
                Priority {sortBy === 'priority' && (sortOrder === 'asc' ? <ChevronUp className="inline-block w-3 h-3" /> : <ChevronDown className="inline-block w-3 h-3" />)}
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan="9" className="px-6 py-12 text-center">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
                    </div>
                  </td>
                </tr>
              ) : dispatches.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-6 py-12 text-center text-slate-500">
                    No dispatches found
                  </td>
                </tr>
              ) : (
                dispatches.map((dispatch, index) => (
                  <motion.tr
                    key={dispatch.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.05 }}
                    className="hover:bg-slate-50"
                  >
                    <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                      {dispatch.dispatch_number}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-700">
                      {dispatch.client_name}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-700">
                      {dispatch.product_name}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-700">
                      {dispatch.quantity}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-700">
                      {dispatch.mode_of_transport}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-700">
                      <div className="max-w-[140px] truncate">{dispatch.destination}</div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(dispatch.status)}`}>
                        {dispatch.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getPriorityColor(dispatch.priority || 'Medium')}`}>
                        {dispatch.priority || 'Medium'}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm">
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => generatePDF(dispatch)}
                          className="p-1.5 text-slate-600 hover:text-blue-500 hover:bg-slate-100 rounded-lg transition-colors"
                          title="Download Invoice"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEdit(dispatch)}
                          className="p-1.5 text-slate-600 hover:text-blue-500 hover:bg-slate-100 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(dispatch.id)}
                          className="p-1.5 text-slate-600 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} results
            </p>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setPagination({ ...pagination, page: pagination.page - 1 })}
                disabled={pagination.page === 1}
                className="px-3 py-1 border border-slate-300 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
              >
                Previous
              </button>
              <span className="text-sm text-slate-600">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                onClick={() => setPagination({ ...pagination, page: pagination.page + 1 })}
                disabled={pagination.page === pagination.pages}
                className="px-3 py-1 border border-slate-300 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
              >
                Next
              </button>

              {/* page size selector */}
              <div className="ml-4 flex items-center space-x-1">
                <span className="text-sm text-slate-600">Show</span>
                <select
                  value={pagination.limit}
                  onChange={(e) => setPagination({ ...pagination, limit: parseInt(e.target.value, 10), page: 1 })}
                  className="px-2 py-1 border border-slate-300 rounded-lg text-sm"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </motion.div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteModal.show && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md"
            >
              <div className="p-6 text-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Trash2 className="w-8 h-8 text-red-500" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-2">Delete Dispatch</h3>
                <p className="text-slate-500 mb-6">Are you sure you want to delete this dispatch? This action cannot be undone.</p>
                <div className="flex gap-3">
                  <button
                    onClick={cancelDelete}
                    className="flex-1 px-4 py-2.5 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmDelete}
                    className="flex-1 px-4 py-2.5 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[85vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between p-6 border-b border-slate-200">
                <h2 className="text-xl font-semibold text-slate-900">
                  {editingDispatch ? 'Edit Dispatch' : 'Create New Dispatch'}
                </h2>
                <button
                  onClick={() => {
                    setShowModal(false);
                    setFormError('');
                    setStockCheck(null);
                  }}
                  className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>
              
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {formError && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Client Name *
                    </label>
                    <input
                      type="text"
                      name="client_name"
                      value={formData.client_name}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter client name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Product Name *
                    </label>
                    <input
                      type="text"
                      name="product_name"
                      value={formData.product_name}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter product name"
                    />
                  </div>
                </div>

                {/* Quantity and Price */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Quantity *
                    </label>
                    <input
                      type="number"
                      name="quantity"
                      value={formData.quantity}
                      onChange={handleChange}
                      required
                      min="1"
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="100"
                    />
                    {!editingDispatch && STOCK_DEDUCT_STATUSES.has(formData.status) && (
                      <div className="mt-1 text-xs">
                        {stockChecking && (
                          <p className="text-slate-500">Checking stock...</p>
                        )}
                        {!stockChecking && stockCheck?.status === 'ok' && (
                          <p className="text-emerald-600">
                            {stockCheck.message}
                          </p>
                        )}
                        {!stockChecking && stockCheck?.status === 'low' && (
                          <p className="text-amber-600">
                            {stockCheck.message}
                          </p>
                        )}
                        {!stockChecking && stockCheck?.status === 'insufficient' && (
                          <p className="text-rose-600">
                            {stockCheck.message}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Unit Price ($)
                    </label>
                    <input
                      type="number"
                      name="unit_price"
                      value={formData.unit_price}
                      onChange={handleChange}
                      min="0"
                      step="0.01"
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="0.00"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Mode of Transport *
                  </label>
                  <select
                    name="mode_of_transport"
                    value={formData.mode_of_transport}
                    onChange={handleChange}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    <option value="Air">Air</option>
                    <option value="Sea">Sea</option>
                    <option value="Road">Road</option>
                    <option value="Rail">Rail</option>
                  </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Status
                    </label>
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleChange}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    >
                      {STATUS_OPTIONS.map((statusOption) => (
                        <option key={statusOption} value={statusOption}>{statusOption}</option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-1">
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Priority
                    </label>
                    <select
                      name="priority"
                      value={formData.priority}
                      onChange={handleChange}
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    >
                      {PRIORITY_OPTIONS.map((priorityOption) => (
                        <option key={priorityOption} value={priorityOption}>{priorityOption}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Destination */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Destination *
                  </label>
                  <textarea
                    name="destination"
                    value={formData.destination}
                    onChange={handleChange}
                    required
                    rows="2"
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter destination address"
                  ></textarea>
                </div>
                
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setFormError('');
                      setStockCheck(null);
                    }}
                    className="flex-1 px-4 py-2.5 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                  >
                    {editingDispatch ? 'Update' : 'Create'} Dispatch
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Dispatches;
