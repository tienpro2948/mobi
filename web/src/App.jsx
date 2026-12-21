import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './routes/ProtectedRoute';
import RoleRoute from './routes/RoleRoute';
import MainLayout from './layouts/MainLayout';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import NotFoundPage from './pages/NotFoundPage';
import PropertyListPage from './pages/properties/PropertyListPage';
import PropertyDetailPage from './pages/properties/PropertyDetailPage';
import PropertyFormPage from './pages/properties/PropertyFormPage';
import CustomerListPage from './pages/customers/CustomerListPage';
import CustomerDetailPage from './pages/customers/CustomerDetailPage';
import CustomerFormPage from './pages/customers/CustomerFormPage';
import ViewingCalendarPage from './pages/viewings/ViewingCalendarPage';
import PipelinePage from './pages/pipeline/PipelinePage';
import FeedbackLogPage from './pages/feedback/FeedbackLogPage';
import ReportPage from './pages/reports/ReportPage';
import UserListPage from './pages/users/UserListPage';
import DownloadPage, { PublicDownloadPage } from './pages/DownloadPage';
import { ROLES } from './utils/constants';
import './styles/properties.css';
import './styles/crm.css';
import './styles/admin.css';
import './styles/download.css';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage />} />
      <Route path="/register" element={<AuthPage />} />
      <Route path="/tai-app" element={<PublicDownloadPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path="/" element={<DashboardPage />} />

          <Route path="/properties" element={<PropertyListPage />} />
          <Route path="/properties/:id" element={<PropertyDetailPage />} />
          <Route element={<RoleRoute allowedRoles={[ROLES.MANAGER]} />}>
            <Route path="/properties/new" element={<PropertyFormPage />} />
            <Route path="/properties/:id/edit" element={<PropertyFormPage />} />
          </Route>

          <Route path="/customers" element={<CustomerListPage />} />
          <Route path="/customers/new" element={<CustomerFormPage />} />
          <Route path="/customers/:id" element={<CustomerDetailPage />} />
          <Route path="/customers/:id/edit" element={<CustomerFormPage />} />

          <Route path="/viewings" element={<ViewingCalendarPage />} />
          <Route path="/pipeline" element={<PipelinePage />} />
          <Route path="/feedback" element={<FeedbackLogPage />} />
          <Route path="/android" element={<DownloadPage />} />

          <Route element={<RoleRoute allowedRoles={[ROLES.MANAGER]} />}>
            <Route path="/reports" element={<ReportPage />} />
            <Route path="/users" element={<UserListPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}