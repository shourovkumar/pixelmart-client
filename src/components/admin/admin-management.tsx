'use client';

import { useEffect, useState } from 'react';

import { toast } from 'sonner';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

interface ApiResponse<T> {
  success?: boolean;
  message?: string;
  data?: T;
}

interface Pagination {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

type AdminRole = 'buyer' | 'seller' | 'admin';

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'buyer' | 'seller' | 'admin';
  accountStatus: 'active' | 'blocked';
  image: string | null;
  createdAt: string | null;
  sellerApplicationStatus: string | null;
}

interface AdminUsersResponse {
  users: AdminUser[];
  pagination: Pagination;
  currentAdminId: string;
  activeAdminCount: number;
}

interface AdminOrderItem {
  productId: string;
  productName: string;
  category: string;
  thumbnailUrl: string;
  sellerName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  platformCommission: number;
  sellerEarnings: number;
}

interface AdminOrder {
  id: string;
  orderNumber: string;
  buyer: {
    name: string;
    email: string;
  };
  items: AdminOrderItem[];
  itemCount: number;
  currency: string;
  subtotal: number;
  total: number;
  platformCommission: number;
  sellerEarnings: number;
  orderStatus: string;
  paymentStatus: string;
  payment: {
    provider: string | null;
    transactionId: string | null;
    paidAt: string | null;
  };
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
}

interface AdminOrdersResponse {
  orders: AdminOrder[];
  pagination: Pagination;
}

async function requestAdminApi<T>(
  path: string,
  options: {
    signal?: AbortSignal;
    method?: 'GET' | 'PATCH';
    body?: unknown;
  } = {},
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
    signal: options.signal,
  });

  const payload = (await response.json().catch(() => null)) as
    | ApiResponse<T>
    | null;

  if (!response.ok || !payload?.success || payload.data === undefined) {
    throw new Error(
      payload?.message ?? 'The Admin request could not be completed.',
    );
  }

  return payload.data;
}

function money(value: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

function formatDate(value: string | null): string {
  if (!value) {
    return '—';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function StatusBadge({ value }: { value: string }) {
  const tone =
    value === 'active' ||
    value === 'paid' ||
    value === 'completed' ||
    value === 'approved'
      ? 'bg-emerald-50 text-emerald-700'
      : value === 'blocked' ||
          value === 'failed' ||
          value === 'rejected' ||
          value === 'cancelled' ||
          value === 'refunded'
        ? 'bg-red-50 text-red-700'
        : value === 'review_required' ||
            value === 'pending' ||
            value === 'pending_payment'
          ? 'bg-amber-50 text-amber-700'
          : 'bg-slate-100 text-slate-600';

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${tone}`}>
      {value.replaceAll('_', ' ')}
    </span>
  );
}

function PaginationControls({
  pagination,
  loading,
  onPrevious,
  onNext,
}: {
  pagination: Pagination | null;
  loading: boolean;
  onPrevious: () => void;
  onNext: () => void;
}) {
  if (!pagination) {
    return null;
  }

  return (
    <div className="flex flex-col justify-between gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
      <p className="text-xs text-slate-500">
        Page {pagination.page} of {Math.max(1, pagination.totalPages)}
        {' · '}
        {pagination.totalItems.toLocaleString('en-US')} records
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onPrevious}
          disabled={loading || !pagination.hasPreviousPage}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={loading || !pagination.hasNextPage}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}

function PanelError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div role="alert" className="p-6 text-center">
      <p className="text-sm font-semibold text-red-700">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
      >
        Try again
      </button>
    </div>
  );
}

export default function AdminManagement() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [userPagination, setUserPagination] = useState<Pagination | null>(null);
  const [currentAdminId, setCurrentAdminId] = useState('');
  const [activeAdminCount, setActiveAdminCount] = useState(0);
  const [updatingRoleUserId, setUpdatingRoleUserId] = useState('');
  const [pendingRoleAction, setPendingRoleAction] = useState<{
    userId: string;
    nextRole: AdminRole;
  } | null>(null);
  const [userPage, setUserPage] = useState(1);
  const [userSearchInput, setUserSearchInput] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [userRole, setUserRole] = useState('');
  const [userStatus, setUserStatus] = useState('');
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState('');
  const [updatingUserId, setUpdatingUserId] = useState('');
  const [pendingUserAction, setPendingUserAction] = useState<{
    userId: string;
    nextStatus: 'active' | 'blocked';
  } | null>(null);

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [orderPagination, setOrderPagination] =
    useState<Pagination | null>(null);
  const [orderPage, setOrderPage] = useState(1);
  const [orderSearchInput, setOrderSearchInput] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState('');

  const [userRefreshKey, setUserRefreshKey] = useState(0);
  const [orderRefreshKey, setOrderRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadUsers() {
      setUsersLoading(true);
      setUsersError('');

      try {
        const query = new URLSearchParams({
          page: String(userPage),
          limit: '10',
        });

        if (userSearch) query.set('search', userSearch);
        if (userRole) query.set('role', userRole);
        if (userStatus) query.set('accountStatus', userStatus);

        const result = await requestAdminApi<AdminUsersResponse>(
          `/api/admin/management/users?${query.toString()}`,
          { signal: controller.signal },
        );

        if (controller.signal.aborted) return;

        setUsers(result.users);
        setUserPagination(result.pagination);
        setCurrentAdminId(result.currentAdminId);
        setActiveAdminCount(result.activeAdminCount);
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;

        const message =
          error instanceof Error ? error.message : 'Unable to load users.';

        setUsersError(message);
        toast.error('Could not load user accounts', {
          description: message,
        });
      } finally {
        if (!controller.signal.aborted) setUsersLoading(false);
      }
    }

    void loadUsers();

    return () => controller.abort();
  }, [userPage, userSearch, userRole, userStatus, userRefreshKey]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOrders() {
      setOrdersLoading(true);
      setOrdersError('');

      try {
        const query = new URLSearchParams({
          page: String(orderPage),
          limit: '10',
        });

        if (orderSearch) query.set('search', orderSearch);
        if (orderStatus) query.set('orderStatus', orderStatus);
        if (paymentStatus) query.set('paymentStatus', paymentStatus);

        const result = await requestAdminApi<AdminOrdersResponse>(
          `/api/admin/management/orders?${query.toString()}`,
          { signal: controller.signal },
        );

        if (controller.signal.aborted) return;

        setOrders(result.orders);
        setOrderPagination(result.pagination);
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;

        const message =
          error instanceof Error ? error.message : 'Unable to load orders.';

        setOrdersError(message);
        toast.error('Could not load marketplace orders', {
          description: message,
        });
      } finally {
        if (!controller.signal.aborted) setOrdersLoading(false);
      }
    }

    void loadOrders();

    return () => controller.abort();
  }, [
    orderPage,
    orderSearch,
    orderStatus,
    paymentStatus,
    orderRefreshKey,
  ]);

  async function updateUserStatus(
    user: AdminUser,
    nextStatus: 'active' | 'blocked',
  ) {
    setPendingUserAction(null);
    setUpdatingUserId(user.id);

    try {
      const result = await requestAdminApi<{
        user: AdminUser;
        changed: boolean;
      }>(`/api/admin/management/users/${user.id}/status`, {
        method: 'PATCH',
        body: {
          accountStatus: nextStatus,
        },
      });

      setUsers(current =>
        current.map(item =>
          item.id === user.id ? result.user : item,
        ),
      );

      toast.success(
        result.changed
          ? `Account ${nextStatus === 'blocked' ? 'blocked' : 'unblocked'} successfully.`
          : 'Account already has this status.',
      );
    } catch (error) {
      toast.error('Could not update account', {
        description:
          error instanceof Error ? error.message : 'Please try again.',
      });
    } finally {
      setUpdatingUserId('');
    }
  }

  async function updateUserRole(
    user: AdminUser,
    nextRole: AdminRole,
  ) {
    setPendingRoleAction(null);
    setPendingUserAction(null);
    setUpdatingRoleUserId(user.id);

    try {
      const result = await requestAdminApi<{
        user: AdminUser;
        changed: boolean;
      }>('/api/admin/management/users/' + user.id + '/role', {
        method: 'PATCH',
        body: { role: nextRole },
      });

      setUsers(current =>
        current.map(item =>
          item.id === user.id ? result.user : item,
        ),
      );

      if (result.changed && user.accountStatus === 'active') {
        if (user.role !== 'admin' && nextRole === 'admin') {
          setActiveAdminCount(value => value + 1);
        } else if (user.role === 'admin' && nextRole !== 'admin') {
          setActiveAdminCount(value => Math.max(0, value - 1));
        }
      }

      toast.success(
        result.changed
          ? 'User role changed to ' + nextRole + '.'
          : 'User already has this role.',
      );
    } catch (error) {
      toast.error('Could not update user role', {
        description:
          error instanceof Error ? error.message : 'Please try again.',
      });
    } finally {
      setUpdatingRoleUserId('');
    }
  }

  function applyUserSearch() {
    setUserPage(1);
    setUserSearch(userSearchInput.trim());
  }

  function applyOrderSearch() {
    setOrderPage(1);
    setOrderSearch(orderSearchInput.trim());
  }

  return (
    <section className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-700">
          Marketplace operations
        </p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">
          User &amp; Order Management
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Find user accounts, manage Buyer and Seller access, and inspect
          marketplace orders and payment records.
        </p>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-lg font-bold text-slate-950">
                User Management
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Search users and manage Buyer/Seller account access.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setUserRefreshKey(value => value + 1)}
              disabled={usersLoading}
              className="min-h-10 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              ↻ Refresh users
            </button>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-[minmax(220px,1fr)_170px_170px_auto]">
            <input
              value={userSearchInput}
              onChange={event => setUserSearchInput(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter') applyUserSearch();
              }}
              placeholder="Search by name or email..."
              maxLength={100}
              className="min-h-11 rounded-xl border border-slate-300 px-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />

            <select
              value={userRole}
              onChange={event => {
                setUserPage(1);
                setUserRole(event.target.value);
              }}
              className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-violet-500"
            >
              <option value="">All roles</option>
              <option value="buyer">Buyer</option>
              <option value="seller">Seller</option>
              <option value="admin">Admin</option>
            </select>

            <select
              value={userStatus}
              onChange={event => {
                setUserPage(1);
                setUserStatus(event.target.value);
              }}
              className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-violet-500"
            >
              <option value="">All account statuses</option>
              <option value="active">Active</option>
              <option value="blocked">Blocked</option>
            </select>

            <button
              type="button"
              onClick={applyUserSearch}
              className="min-h-11 rounded-xl bg-violet-700 px-5 text-sm font-semibold text-white transition hover:bg-violet-800"
            >
              Search
            </button>
          </div>
        </div>

        {usersError ? (
          <PanelError
            message={usersError}
            onRetry={() => setUserRefreshKey(value => value + 1)}
          />
        ) : usersLoading && users.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Loading user accounts...
          </div>
        ) : users.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold sm:px-6">User</th>
                    <th className="px-4 py-4 font-semibold">Role</th>
                    <th className="px-4 py-4 font-semibold">Account</th>
                    <th className="px-4 py-4 font-semibold">Joined</th>
                    <th className="px-5 py-4 text-right font-semibold sm:px-6">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map(user => (
                    <tr key={user.id} className="hover:bg-slate-50">
                      <td className="px-5 py-4 sm:px-6">
                        <p className="font-semibold text-slate-800">
                          {user.name}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {user.email}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex min-w-[150px] flex-col items-start gap-2">
                          <select
                            aria-label={'Change role for ' + user.name}
                            value={
                              pendingRoleAction?.userId === user.id
                                ? pendingRoleAction.nextRole
                                : user.role
                            }
                            onChange={event => {
                              const nextRole = event.target.value as AdminRole;

                              if (nextRole === user.role) {
                                setPendingRoleAction(null);
                                return;
                              }

                              setPendingUserAction(null);
                              setPendingRoleAction({
                                userId: user.id,
                                nextRole,
                              });
                            }}
                            disabled={
                              updatingRoleUserId === user.id ||
                              user.id === currentAdminId ||
                              (
                                user.role === 'admin' &&
                                user.accountStatus === 'active' &&
                                activeAdminCount <= 1
                              )
                            }
                            className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-violet-500 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60"
                          >
                            <option value="buyer">Buyer</option>
                            <option
                              value="seller"
                              disabled={
                                user.sellerApplicationStatus !== 'approved' &&
                                user.role !== 'seller'
                              }
                            >
                              Seller
                            </option>
                            <option
                              value="admin"
                              disabled={
                                user.accountStatus === 'blocked' &&
                                user.role !== 'admin'
                              }
                            >
                              Admin
                            </option>
                          </select>

                          {pendingRoleAction?.userId === user.id && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  void updateUserRole(
                                    user,
                                    pendingRoleAction.nextRole,
                                  );
                                }}
                                disabled={updatingRoleUserId === user.id}
                                className="rounded-md bg-violet-700 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
                              >
                                {updatingRoleUserId === user.id
                                  ? 'Saving...'
                                  : 'Confirm'}
                              </button>

                              <button
                                type="button"
                                onClick={() => setPendingRoleAction(null)}
                                disabled={updatingRoleUserId === user.id}
                                className="rounded-md border border-slate-300 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                              >
                                Cancel
                              </button>
                            </div>
                          )}

                          {user.id === currentAdminId && (
                            <span className="text-[10px] text-slate-400">
                              Your account
                            </span>
                          )}

                          {user.role === 'admin' &&
                            user.accountStatus === 'active' &&
                            activeAdminCount <= 1 && (
                              <span className="text-[10px] text-amber-700">
                                Last active Admin protected
                              </span>
                            )}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge value={user.accountStatus} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-slate-500">
                        {formatDate(user.createdAt)}
                      </td>
                      <td className="px-5 py-4 text-right sm:px-6">
                        {user.role === 'admin' ? (
                          <span className="text-xs font-medium text-slate-400">
                            Protected
                          </span>
                        ) : (
                          pendingUserAction?.userId === user.id ? (
                            <span className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  void updateUserStatus(user, pendingUserAction.nextStatus);
                                }}
                                className="rounded-lg bg-violet-700 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-800"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingUserAction(null)}
                                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setPendingUserAction({
                                  userId: user.id,
                                  nextStatus: user.accountStatus === 'active' ? 'blocked' : 'active',
                                })
                              }
                              disabled={updatingUserId === user.id}
                              className={`rounded-lg px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                                user.accountStatus === 'active'
                                  ? 'border border-red-200 text-red-700 hover:bg-red-50'
                                  : 'border border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                              }`}
                            >
                              {updatingUserId === user.id
                                ? 'Updating...'
                                : user.accountStatus === 'active'
                                  ? 'Block'
                                  : 'Unblock'}
                            </button>
                          )
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <PaginationControls
              pagination={userPagination}
              loading={usersLoading}
              onPrevious={() => setUserPage(value => Math.max(1, value - 1))}
              onNext={() => setUserPage(value => value + 1)}
            />
          </>
        ) : (
          <div className="px-5 py-12 text-center">
            <p className="text-sm font-semibold text-slate-800">
              No users found
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try a different search term or filter.
            </p>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-lg font-bold text-slate-950">
                Order Management
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Inspect orders, Buyer details and payment states. This view
                does not alter order or payment status.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setOrderRefreshKey(value => value + 1)}
              disabled={ordersLoading}
              className="min-h-10 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              ↻ Refresh orders
            </button>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-[minmax(220px,1fr)_190px_190px_auto]">
            <input
              value={orderSearchInput}
              onChange={event => setOrderSearchInput(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter') applyOrderSearch();
              }}
              placeholder="Order number, Buyer name or email..."
              maxLength={100}
              className="min-h-11 rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
            />

            <select
              value={orderStatus}
              onChange={event => {
                setOrderPage(1);
                setOrderStatus(event.target.value);
              }}
              className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-violet-500"
            >
              <option value="">All order statuses</option>
              <option value="pending_payment">Pending payment</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="expired">Expired</option>
              <option value="refunded">Refunded</option>
            </select>

            <select
              value={paymentStatus}
              onChange={event => {
                setOrderPage(1);
                setPaymentStatus(event.target.value);
              }}
              className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-violet-500"
            >
              <option value="">All payment statuses</option>
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="review_required">Review required</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
              <option value="expired">Expired</option>
              <option value="refunded">Refunded</option>
            </select>

            <button
              type="button"
              onClick={applyOrderSearch}
              className="min-h-11 rounded-xl bg-violet-700 px-5 text-sm font-semibold text-white transition hover:bg-violet-800"
            >
              Search
            </button>
          </div>
        </div>

        {ordersError ? (
          <PanelError
            message={ordersError}
            onRetry={() => setOrderRefreshKey(value => value + 1)}
          />
        ) : ordersLoading && orders.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Loading marketplace orders...
          </div>
        ) : orders.length > 0 ? (
          <>
            <div className="divide-y divide-slate-200">
              {orders.map(order => (
                <details key={order.id} className="group px-5 py-5 sm:px-6">
                  <summary className="flex cursor-pointer list-none flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-slate-900">
                          {order.orderNumber}
                        </p>
                        <StatusBadge value={order.orderStatus} />
                        <StatusBadge value={order.paymentStatus} />
                      </div>
                      <p className="mt-2 text-xs text-slate-500">
                        {order.buyer.name} · {order.buyer.email}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {formatDate(order.createdAt)} · {order.itemCount} items
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-5 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <p className="text-lg font-bold text-slate-950">
                          {money(order.total, order.currency)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {order.payment.provider ?? 'No gateway recorded'}
                        </p>
                      </div>
                      <span
                        aria-hidden="true"
                        className="text-lg text-slate-400 transition group-open:rotate-180"
                      >
                       ⌄
                      </span>
                    </div>
                  </summary>

                  <div className="mt-5 rounded-xl bg-slate-50 p-4">
                    <div className="flex flex-wrap justify-between gap-3 border-b border-slate-200 pb-3">
                      <div>
                        <p className="text-xs text-slate-500">Transaction ID</p>
                        <p className="mt-1 break-all text-xs font-medium text-slate-700">
                          {order.payment.transactionId ?? 'Not available'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Paid at</p>
                        <p className="mt-1 text-xs font-medium text-slate-700">
                          {formatDate(order.payment.paidAt)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 space-y-3">
                      {order.items.map((item, index) => (
                        <div
                          key={`${item.productId}-${index}`}
                          className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-3 last:border-0 last:pb-0 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-800">
                              {item.productName}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {item.category} · Seller: {item.sellerName} ·
                              Qty {item.quantity}
                            </p>
                          </div>
                          <div className="text-left sm:text-right">
                            <p className="text-sm font-semibold text-slate-800">
                              {money(item.lineTotal, order.currency)}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              Commission {money(item.platformCommission, order.currency)}
                              {' · '}
                              Seller {money(item.sellerEarnings, order.currency)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-3">
                      <div>
                        <p className="text-xs text-slate-500">Order total</p>
                        <p className="mt-1 font-bold text-slate-900">
                          {money(order.total, order.currency)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Platform commission</p>
                        <p className="mt-1 font-bold text-amber-700">
                          {money(order.platformCommission, order.currency)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Seller earnings</p>
                        <p className="mt-1 font-bold text-emerald-700">
                          {money(order.sellerEarnings, order.currency)}
                        </p>
                      </div>
                    </div>
                  </div>
                </details>
              ))}
            </div>

            <PaginationControls
              pagination={orderPagination}
              loading={ordersLoading}
              onPrevious={() => setOrderPage(value => Math.max(1, value - 1))}
              onNext={() => setOrderPage(value => value + 1)}
            />
          </>
        ) : (
          <div className="px-5 py-12 text-center">
            <p className="text-sm font-semibold text-slate-800">
              No orders found
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try a different order search or status filter.
            </p>
          </div>
        )}
      </section>
    </section>
  );
}
