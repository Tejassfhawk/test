import React from 'react';
import { useQuery } from 'react-query';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import {
  Users,
  AlertTriangle,
  CheckCircle,
  Clock,
  TrendingUp,
  Package,
  Bell,
  Plus
} from 'lucide-react';
import { apiClient } from '../utils/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const Dashboard = () => {
  const { data: stats, isLoading: statsLoading } = useQuery('dashboardStats', apiClient.getClientStats);
  const { data: recentClients, isLoading: clientsLoading } = useQuery('recentClients', () => 
    apiClient.getClients({ limit: 5, page: 1 })
  );
  const { data: notifications, isLoading: notificationsLoading } = useQuery('recentNotifications', () =>
    apiClient.getNotifications({ limit: 5, page: 1 })
  );

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

  const StatCard = ({ title, value, icon: Icon, color, subtitle }) => (
    <div className="bg-white overflow-hidden shadow rounded-lg">
      <div className="p-5">
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <Icon className={`h-6 w-6 ${color}`} />
          </div>
          <div className="ml-5 w-0 flex-1">
            <dl>
              <dt className="text-sm font-medium text-gray-500 truncate">{title}</dt>
              <dd className="text-lg font-medium text-gray-900">{value}</dd>
              {subtitle && <dd className="text-sm text-gray-500">{subtitle}</dd>}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );

  const RecentClientCard = ({ client }) => {
    const daysUntilExpiry = Math.ceil((new Date(client.softwareEndDate) - new Date()) / (1000 * 60 * 60 * 24));
    const isExpiringSoon = daysUntilExpiry <= 15 && daysUntilExpiry > 0;
    const isExpired = daysUntilExpiry < 0;

    return (
      <div className="bg-white shadow rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h3 className="text-sm font-medium text-gray-900">{client.companyName}</h3>
            <p className="text-sm text-gray-500">{client.contactPerson}</p>
            <p className="text-xs text-gray-400">{client.email}</p>
          </div>
          <div className="ml-4">
            {isExpired ? (
              <span className="badge-danger">Expired</span>
            ) : isExpiringSoon ? (
              <span className="badge-warning">{daysUntilExpiry} days</span>
            ) : (
              <span className="badge-success">Active</span>
            )}
          </div>
        </div>
        <div className="mt-2 text-xs text-gray-500">
          Expires: {format(new Date(client.softwareEndDate), 'MMM dd, yyyy')}
        </div>
      </div>
    );
  };

  const NotificationCard = ({ notification }) => (
    <div className="bg-white shadow rounded-lg p-4">
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <AlertTriangle className="h-5 w-5 text-warning-500" />
        </div>
        <div className="ml-3 flex-1">
          <p className="text-sm font-medium text-gray-900">{notification.title}</p>
          <p className="text-sm text-gray-500">{notification.message}</p>
          <p className="text-xs text-gray-400 mt-1">
            {format(new Date(notification.createdAt), 'MMM dd, yyyy HH:mm')}
          </p>
        </div>
      </div>
    </div>
  );

  if (statsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">Overview of your client subscriptions and AMC status</p>
        </div>
        <Link
          to="/clients/new"
          className="btn-primary"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Client
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Active Clients"
          value={stats?.totalActiveClients || 0}
          icon={Users}
          color="text-primary-600"
        />
        <StatCard
          title="Software Expiring Soon"
          value={stats?.softwareExpiringSoon || 0}
          icon={AlertTriangle}
          color="text-warning-600"
          subtitle="Next 15 days"
        />
        <StatCard
          title="AMC Expiring Soon"
          value={stats?.amcExpiringSoon || 0}
          icon={Clock}
          color="text-danger-600"
          subtitle="Next 15 days"
        />
        <StatCard
          title="Expired Clients"
          value={stats?.totalExpiredClients || 0}
          icon={CheckCircle}
          color="text-success-600"
        />
      </div>

      {/* Charts and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Software Type Distribution */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg leading-6 font-medium text-gray-900">Software Type Distribution</h3>
          </div>
          <div className="card-body">
            {stats?.softwareTypeDistribution && stats.softwareTypeDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={stats.softwareTypeDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {stats.softwareTypeDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-64 text-gray-500">
                No data available
              </div>
            )}
          </div>
        </div>

        {/* Recent Clients */}
        <div className="card">
          <div className="card-header">
            <div className="flex items-center justify-between">
              <h3 className="text-lg leading-6 font-medium text-gray-900">Recent Clients</h3>
              <Link to="/clients" className="text-sm text-primary-600 hover:text-primary-500">
                View all
              </Link>
            </div>
          </div>
          <div className="card-body">
            {clientsLoading ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
              </div>
            ) : recentClients?.clients && recentClients.clients.length > 0 ? (
              <div className="space-y-4">
                {recentClients.clients.map((client) => (
                  <RecentClientCard key={client._id} client={client} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Package className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No clients</h3>
                <p className="mt-1 text-sm text-gray-500">Get started by adding your first client.</p>
                <div className="mt-6">
                  <Link to="/clients/new" className="btn-primary">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Client
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Notifications */}
      <div className="card">
        <div className="card-header">
          <div className="flex items-center justify-between">
            <h3 className="text-lg leading-6 font-medium text-gray-900">Recent Notifications</h3>
            <Link to="/notifications" className="text-sm text-primary-600 hover:text-primary-500">
              View all
            </Link>
          </div>
        </div>
        <div className="card-body">
          {notificationsLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
          ) : notifications?.notifications && notifications.notifications.length > 0 ? (
            <div className="space-y-4">
              {notifications.notifications.map((notification) => (
                <NotificationCard key={notification._id} notification={notification} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Bell className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No notifications</h3>
              <p className="mt-1 text-sm text-gray-500">You're all caught up!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;