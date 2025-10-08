import React, { useEffect, useState } from 'react';
import { getReq } from '../../../lib/axios';
import { DashboardComponent } from '../../../components/DashboardComponent';
import { LoaderBoundary } from '../../../components/LoaderBoundary';
import TableComponent from '../../../components/TableComponent';

interface Applicant {
  _id: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  email: string;
  role: string;
  dateOfBirth: string;
}

interface Application {
  _id: string;
  userId: string | Applicant; // can be just ID or populated object
  isApproved: boolean;
}

interface ApplicantRow extends Applicant {
  status: 'Scholar' | 'Not Scholar' | 'Not Applied';
}

const AdminUsers: React.FC = () => {
  const [rows, setRows] = useState<ApplicantRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        // fetch all applicants
        const applicants: Applicant[] = await getReq('/private/applicants');

        // fetch all applications
        const applications: Application[] = await getReq('/api/application');

        // merge applicants with applications
        const merged: ApplicantRow[] = applicants.map((applicant) => {
          const matchedApp = applications.find((app) => {
            const appUserId =
              typeof app.userId === 'string' ? app.userId : app.userId?._id;
            return String(appUserId) === String(applicant._id);
          });

          return {
            ...applicant,
            status: matchedApp
              ? matchedApp.isApproved
                ? 'Scholar'
                : 'Not Scholar'
              : 'Not Applied',
          };
        });

        setRows(merged);
      } catch (err) {
        console.error('Error fetching data:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const columns = [
    { field: 'firstName', header: 'First Name', isSortable: true },
    { field: 'middleName', header: 'Middle Name', isSortable: true },
    { field: 'lastName', header: 'Last Name', isSortable: true },
    { field: 'email', header: 'Email', isSortable: true },
    { field: 'role', header: 'Role', isSortable: true },
    {
      field: 'dateOfBirth',
      header: 'Date of Birth',
      isSortable: true,
      body: (row: ApplicantRow) =>
        row.dateOfBirth ? new Date(row.dateOfBirth).toLocaleDateString() : '',
    },
    {
      field: 'status',
      header: 'Application Status',
      body: (row: ApplicantRow) => {
        if (row.status === 'Scholar')
          return <span className="badge bg-success">Scholar</span>;
        if (row.status === 'Not Scholar')
          return <span className="badge bg-warning text-dark">Not Scholar</span>;
        return <span className="badge bg-secondary">Not Applied</span>;
      },
    },
  ];

  return (
    <DashboardComponent>
      <div className="dashboard-title mb-3">Available Applicants</div>
      <LoaderBoundary isLoading={isLoading}>
        <TableComponent title="" columns={columns} data={rows} />
      </LoaderBoundary>
    </DashboardComponent>
  );
};

export default AdminUsers;
