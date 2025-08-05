import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  Users,
  Package,
  Bell,
  AlertTriangle,
  TrendingUp,
  Calendar,
  Plus,
  Eye
} from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [recentClients, setRecentClients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsResponse, clientsResponse] = await Promise.all([
        axios.get('/api/clients/dashboard/stats'),
        axios.get('/api/clients?limit=5')
      ]);

      setStats(statsResponse.data);
      setRecentClients(clientsResponse.data.clients);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const statCards = [
    {
      name: 'Total Clients',
      value: stats?.totalClients || 0,
      icon: Users,
      color: 'bg-primary-500',
      href: '/clients'
    },
    {
      name: 'Active Subscriptions',
      value: stats?.activeSubscriptions || 0,
      icon: TrendingUp,
      color: 'bg-success-500',
      href: '/clients'
    },
    {
      name: 'Expiring Soon',
      value: stats?.expiringSoon || 0,
      icon: AlertTriangle,
      color: 'bg-warning-500',
      href: '/clients'
    },
    {
      name: 'Expired Subscriptions',
      value: stats?.expiredSubscriptions || 0,
      icon: Calendar,
      color: 'bg-danger-500',
      href: '/clients'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">Overview of your client subscriptions and AMC contracts</p>
        </div>
        <Link
          to="/clients/new"
          className="btn-primary flex items-center gap-x-2"
        >
          <Plus size={16} />
          Add Client
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.name}
              to={stat.href}
              className="card hover:shadow-md transition-shadow duration-200"
            >
              <div className="card-body">
                <div className="flex items-center">
                  <div className={`flex-shrink-0 p-3 rounded-lg ${stat.color}`}>
                    <Icon className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                    <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Recent Clients */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">Recent Clients</h3>
        </div>
        <div className="card-body">
          {recentClients.length === 0 ? (
            <div className="text-center py-8">
              <Package className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No clients yet</h3>
              <p className="mt-1 text-sm text-gray-500">Get started by adding your first client.</p>
              <div className="mt-6">
                <Link
                  to="/clients/new"
                  className="btn-primary"
                >
                  Add Client
                </Link>
              </div>
            </div>
          ) : (
            <div className="overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Company
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Contact
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Software Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {recentClients.map((client) => (
                    <tr key={client._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {client.companyName}
                          </div>
                          <div className="text-sm text-gray-500">
                            {client.location}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm text-gray-900">
                            {client.contactPerson}
                          </div>
                          <div className="text-sm text-gray-500">
                            {client.email}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-900">
                          {client.softwareType.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`badge badge-${client.status === 'active' ? 'success' : client.status === 'expired' ? 'danger' : 'warning'}`}>
                          {client.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <Link
                          to={`/clients/${client._id}`}
                          className="text-primary-600 hover:text-primary-900 flex items-center gap-x-1"
                        >
                          <Eye size={14} />
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          to="/clients"
          className="card hover:shadow-md transition-shadow duration-200"
        >
          <div className="card-body text-center">
            <Users className="mx-auto h-8 w-8 text-primary-600" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Manage Clients</h3>
            <p className="mt-1 text-sm text-gray-500">View and manage all client records</p>
          </div>
        </Link>

        <Link
          to="/notifications"
          className="card hover:shadow-md transition-shadow duration-200"
        >
          <div className="card-body text-center">
            <Bell className="mx-auto h-8 w-8 text-warning-600" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Notifications</h3>
            <p className="mt-1 text-sm text-gray-500">View system alerts and reminders</p>
          </div>
        </Link>

        <Link
          to="/clients/new"
          className="card hover:shadow-md transition-shadow duration-200"
        >
          <div className="card-body text-center">
            <Plus className="mx-auto h-8 w-8 text-success-600" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Add Client</h3>
            <p className="mt-1 text-sm text-gray-500">Create a new client record</p>
          </div>
        </Link>
      </div>
    </div>
  );
};

export default Dashboard;