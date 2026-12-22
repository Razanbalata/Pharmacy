import type { ComponentType } from 'react'
import type { RouteObject } from 'react-router'
import { paths } from '@/shared/config'
import type { Area } from '@/entities/session'
import { AppLayout } from './AppLayout'
import { AreaGuard } from './AreaGuard'
import { AppSkeleton } from './AppSkeleton'
import { PlatformLayout } from './PlatformLayout'
import { RequireAuth } from './RequireAuth'
import { RootLayout } from './RootLayout'
import { RouteError } from './RouteError'

function page(path: string, load: () => Promise<{ Component: ComponentType }>): RouteObject {
  return { path, lazy: load }
}

/** A page only some roles may open. */
function guarded(path: string, area: Area, load: () => Promise<ComponentType>): RouteObject {
  return {
    path,
    lazy: async () => {
      const Page = await load()
      return {
        Component: () => (
          <AreaGuard area={area}>
            <Page />
          </AreaGuard>
        ),
      }
    },
  }
}

/**
 * Every URL in the app. Keep it in step with pages/README.md.
 * Each page loads only when it is opened, so the first load stays small;
 * while it loads, the page's skeleton shows (see skeletons.ts).
 */
export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <RouteError />,
    hydrateFallbackElement: <AppSkeleton />,
    children: [
      {
        element: <AppLayout />,
        errorElement: <RouteError />,
        children: [
          {
            index: true,
            lazy: async () => ({ Component: (await import('./DashboardEntry')).DashboardEntry }),
          },
          page(paths.gettingStarted, async () => ({
            Component: (await import('@/pages/getting-started')).GettingStartedPage,
          })),
          guarded(paths.alerts, 'alerts', async () => (await import('@/pages/alerts')).AlertsPage),
          guarded(
            paths.invoices,
            'invoices',
            async () => (await import('@/pages/sales/invoices')).InvoicesPage,
          ),
          guarded(
            paths.invoiceDetail,
            'invoices',
            async () => (await import('@/pages/sales/invoice-detail')).InvoiceDetailPage,
          ),
          guarded(
            paths.prescriptions,
            'invoices',
            async () => (await import('@/pages/sales/prescriptions')).PrescriptionsPage,
          ),
          guarded(
            paths.returns,
            'returns',
            async () => (await import('@/pages/sales/returns')).ReturnsPage,
          ),
          guarded(
            paths.refills,
            'customers',
            async () => (await import('@/pages/customers/refills')).RefillsPage,
          ),
          guarded(
            paths.customers,
            'customers',
            async () => (await import('@/pages/customers/list')).CustomersPage,
          ),
          guarded(
            paths.customerDetail,
            'customers',
            async () => (await import('@/pages/customers/statement')).CustomerStatementPage,
          ),
          guarded(
            paths.products,
            'products',
            async () => (await import('@/pages/catalog/products')).ProductsPage,
          ),
          guarded(
            paths.productDetail,
            'products',
            async () => (await import('@/pages/catalog/product-detail')).ProductDetailPage,
          ),
          guarded(
            paths.productNew,
            'catalog',
            async () => (await import('@/pages/catalog/product-form')).ProductFormPage,
          ),
          guarded(
            paths.productEdit,
            'catalog',
            async () => (await import('@/pages/catalog/product-form')).ProductFormPage,
          ),
          guarded(
            paths.productImport,
            'catalog',
            async () => (await import('@/pages/catalog/product-import')).ProductImportPage,
          ),
          guarded(
            paths.productLabels,
            'catalog',
            async () => (await import('@/pages/catalog/product-labels')).ProductLabelsPage,
          ),
          guarded(
            paths.categories,
            'categories',
            async () => (await import('@/pages/catalog/categories')).CategoriesPage,
          ),
          guarded(
            paths.ingredients,
            'ingredients',
            async () => (await import('@/pages/catalog/ingredients')).IngredientsPage,
          ),
          guarded(
            paths.stockCounts,
            'stock',
            async () => (await import('@/pages/stock/counts')).CountsPage,
          ),
          guarded(
            paths.movements,
            'movements',
            async () => (await import('@/pages/stock/movements')).MovementsPage,
          ),
          guarded(
            paths.stockDamage,
            'stock',
            async () => (await import('@/pages/stock/damage')).DamagePage,
          ),
          guarded(
            paths.purchases,
            'purchases',
            async () => (await import('@/pages/purchasing/purchases')).PurchasesPage,
          ),
          guarded(
            paths.purchaseNew,
            'purchases',
            async () => (await import('@/pages/purchasing/purchase-order')).PurchaseOrderPage,
          ),
          guarded(
            paths.purchaseDetail,
            'purchases',
            async () => (await import('@/pages/purchasing/purchase-order')).PurchaseOrderPage,
          ),
          guarded(
            paths.purchaseReceive,
            'purchases',
            async () => (await import('@/pages/purchasing/purchase-receive')).PurchaseReceivePage,
          ),
          guarded(
            paths.suppliers,
            'suppliers',
            async () => (await import('@/pages/purchasing/suppliers')).SuppliersPage,
          ),
          guarded(
            paths.supplierDetail,
            'suppliers',
            async () =>
              (await import('@/pages/purchasing/supplier-statement')).SupplierStatementPage,
          ),
          guarded(
            paths.shifts,
            'finance',
            async () => (await import('@/pages/finance/shifts')).ShiftsPage,
          ),
          guarded(
            paths.expenses,
            'finance',
            async () => (await import('@/pages/finance/expenses')).ExpensesPage,
          ),
          guarded(
            paths.payers,
            'finance',
            async () => (await import('@/pages/finance/payers')).PayersPage,
          ),
          guarded(
            paths.payerDetail,
            'finance',
            async () => (await import('@/pages/finance/payer-statement')).PayerStatementPage,
          ),
          guarded(
            paths.reports,
            'reports',
            async () => (await import('@/pages/reports')).ReportsPage,
          ),
          guarded(
            paths.assistant,
            'assistant',
            async () => (await import('@/pages/assistant')).AssistantPage,
          ),
          guarded(paths.staff, 'staff', async () => (await import('@/pages/staff')).StaffPage),
          guarded(
            paths.activity,
            'staff',
            async () => (await import('@/pages/activity')).ActivityPage,
          ),
          guarded(
            paths.settings,
            'settings',
            async () => (await import('@/pages/settings')).SettingsPage,
          ),
          {
            path: paths.uiKit,
            lazy: async () => ({ Component: (await import('@/pages/ui-kit')).UiKitPage }),
          },
          {
            path: '*',
            lazy: async () => ({ Component: (await import('@/pages/not-found')).NotFoundPage }),
          },
        ],
      },
      {
        element: <PlatformLayout />,
        errorElement: <RouteError />,
        children: [
          page(paths.platformRequests, async () => ({
            Component: (await import('@/pages/platform/requests')).PlatformRequestsPage,
          })),
          page(paths.platformPharmacies, async () => ({
            Component: (await import('@/pages/platform/pharmacies')).PlatformPharmaciesPage,
          })),
          page(paths.platformPharmacyDetail, async () => ({
            Component: (await import('@/pages/platform/pharmacy-detail')).PlatformPharmacyPage,
          })),
          page(paths.platformBilling, async () => ({
            Component: (await import('@/pages/platform/billing')).PlatformBillingPage,
          })),
          page(paths.platformBackups, async () => ({
            Component: (await import('@/pages/platform/backups')).PlatformBackupsPage,
          })),
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          guarded(
            paths.shift,
            'sales',
            async () => (await import('@/pages/sales/shift')).ShiftPage,
          ),
          guarded(paths.pos, 'sales', async () => (await import('@/pages/sales/pos')).PosPage),
          page(paths.setup, async () => ({ Component: (await import('@/pages/setup')).SetupPage })),
          page(paths.changePassword, async () => ({
            Component: (await import('@/pages/auth/change-password')).ChangePasswordPage,
          })),
        ],
      },
      page(paths.welcome, async () => ({
        Component: (await import('@/pages/landing')).LandingPage,
      })),
      page(paths.login, async () => ({
        Component: (await import('@/pages/auth/login')).LoginPage,
      })),
      page(paths.join, async () => ({ Component: (await import('@/pages/auth/join')).JoinPage })),
      page(paths.activate, async () => ({
        Component: (await import('@/pages/auth/activate')).ActivatePage,
      })),
      page(paths.forgotPassword, async () => ({
        Component: (await import('@/pages/auth/forgot-password')).ForgotPasswordPage,
      })),
      page(paths.terms, async () => ({
        Component: (await import('@/pages/legal')).TermsPage,
      })),
      page(paths.privacy, async () => ({
        Component: (await import('@/pages/legal')).PrivacyPage,
      })),
    ],
  },
]
