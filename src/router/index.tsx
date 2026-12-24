import { createBrowserRouter } from "react-router-dom";
import { RootLayout } from "@/layouts/RootLayout";
import { AboutPage } from "@/pages/AboutPage";
import { CatalogPage } from "@/pages/CatalogPage";
import { CartPage } from "@/pages/CartPage";
import { FavoritesPage } from "@/pages/FavoritesPage";
import { HomePage } from "@/pages/HomePage";
import { LoginPage } from "@/pages/LoginPage";
import { AdminCatalogPage } from "@/pages/admin/AdminCatalogPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { ProductDetailPage } from "@/pages/ProductDetailPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { ContactPage } from "@/pages/ContactPage";
import { ADMIN_ROLES, OPERATIONAL_ROLES } from "@/store/auth.store";
import { PATHS } from "./paths";
import { CheckoutPage } from "@/pages/checkout/CheckoutPage";
import { PurchasesPage } from "@/pages/PurchasesPage";
import { AccountPage } from "@/pages/AccountPage";
import { GuestRoute, ProtectedRoute } from "./ProtectedRoute";
import { AdminOrdersPage } from "@/pages/admin/AdminOrdersPage";
import { AdminCouponsPage } from "@/pages/admin/AdminCouponsPage";
import { AdminLayout } from "@/layouts/AdminLayout";
import { AdminDashboardPage } from "@/pages/admin/AdminDashboardPage";
import { AdminMetricsPage } from "@/pages/admin/AdminMetricsPage";
import { AdminInquiriesPage } from "@/pages/admin/AdminInquiriesPage";
import { AdminDistributionsPage } from "@/pages/admin/AdminDistributionsPage";
import { AdminUsersPage } from "@/pages/admin/AdminUsersPage";
import AdminPaymentsPage from "@/pages/admin/AdminPaymentsPage";
import { KitBuilderPage } from "@/pages/KitBuilderPage";
import { NotificationsPage } from "@/pages/NotificationsPage";
import { AdminFeatureAccessPage } from "@/pages/admin/AdminFeatureAccessPage";
import { AdminKitCompatibilityPage } from "@/pages/admin/AdminKitCompatibilityPage";
import { AdminMaintenancePage } from "@/pages/admin/AdminMaintenancePage";

export const router = createBrowserRouter([
	{
		element: <RootLayout />,
		children: [
			// Public
			{ path: PATHS.home, element: <HomePage /> },
			{ path: PATHS.catalog, element: <CatalogPage /> },
			{ path: PATHS.kit, element: <KitBuilderPage /> },
			{ path: PATHS.productDetail, element: <ProductDetailPage /> },
			{ path: PATHS.about, element: <AboutPage /> },
			{ path: PATHS.contact, element: <ContactPage /> },
			{ path: PATHS.cart, element: <CartPage /> },
			{ path: PATHS.favorites, element: <FavoritesPage /> },

			// Only without a session
			{
				element: <GuestRoute />,
				children: [
					{ path: PATHS.login, element: <LoginPage /> },
					{ path: PATHS.register, element: <RegisterPage /> },
				],
			},

			// Any logged-in user
			{
				element: <ProtectedRoute />,
				children: [
					{ path: PATHS.purchases, element: <PurchasesPage /> },
					{ path: PATHS.account, element: <AccountPage /> },
					{ path: PATHS.notifications, element: <NotificationsPage /> },
					{ path: PATHS.checkout, element: <CheckoutPage /> },
				],
			},

			// Admin and Master Admin
			{
				element: <ProtectedRoute roles={OPERATIONAL_ROLES} />,
				children: [
					{
						path: PATHS.admin,
						element: <AdminLayout />,
						children: [
							{ index: true, element: <AdminDashboardPage /> },
							{ path: PATHS.adminCatalog, element: <AdminCatalogPage /> },
							{
								path: PATHS.adminDistributions,
								element: <AdminDistributionsPage />,
							},
							{ path: PATHS.adminMetrics, element: <AdminMetricsPage /> },
							{ path: PATHS.adminOrders, element: <AdminOrdersPage /> },
							{ path: PATHS.adminPayments, element: <AdminPaymentsPage /> },
							{ path: PATHS.adminPromotions, element: <AdminCouponsPage /> },
							{ path: PATHS.adminFeatureAccess, element: <AdminFeatureAccessPage /> },
							{ path: PATHS.adminKitCompatibility, element: <AdminKitCompatibilityPage /> },
							{
								path: PATHS.adminMaintenance,
								element: <ProtectedRoute roles={ADMIN_ROLES} />,
								children: [{ index: true, element: <AdminMaintenancePage /> }],
							},
							{ path: PATHS.adminInquiries, element: <AdminInquiriesPage /> },
							{
								path: PATHS.adminUsers,
								element: <ProtectedRoute roles={ADMIN_ROLES} />,
								children: [{ index: true, element: <AdminUsersPage /> }],
							},
						],
					},
				],
			},

			{ path: "*", element: <NotFoundPage /> },
		],
	},
]);
