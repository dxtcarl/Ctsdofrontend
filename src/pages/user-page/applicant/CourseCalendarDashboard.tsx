import React, { useEffect, useState } from 'react';
import { Card, Spinner, Alert, Row, Col, Badge } from 'react-bootstrap';
import { getReq } from '../../../lib/axios';
import { FormatDate } from '../../../lib/formatter';
import type { Course } from '../../../types/common.types';
import { CourseCalendar } from '../../../components/CourseCalendar';
import { DashboardComponent } from '../../../components/DashboardComponent';

interface EnrolledCourse extends Course {
  registrationDate?: Date;
  status?: 'In Progress' | 'Completed' | 'Cancelled';
}

const CourseCalendarDashboard: React.FC = () => {
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourse[]>([]);
  const [completedCourses, setCompletedCourses] = useState<EnrolledCourse[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  const fetchCourses = async () => {
    setLoading(true);
    setError('');
    try {
      // Fetch user registrations for active/upcoming
      const registrations = await getReq('/api/registration/user');

      // Fetch all courses to get complete course information
      const allCoursesData = await getReq('/api/courses');

      // Map registrations to courses with enrollment info
      const enrolled = registrations.map((reg: any) => {
        const courseData = allCoursesData.find((course: Course) => course._id === reg.courseId);
        if (!courseData) return null;
        return {
          ...courseData,
          registrationDate: reg.entryDate,
          status: reg.status || determineCourseStatus(courseData)
        };
      }).filter((c: any) => c !== null);

      setEnrolledCourses(enrolled);

      // Fetch completed courses separately
      const completed = await getReq('/api/courses/completed');
      setCompletedCourses(completed);
    } catch (err: unknown) {
      console.error('Error fetching courses:', err);
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(`Failed to load courses: ${message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  // Determine course status if missing
  const determineCourseStatus = (course: Course): 'In Progress' | 'Upcoming' | 'Completed' => {
    const today = new Date();
    if (!course.startDate || !course.endDate) return 'In Progress';
    const start = new Date(course.startDate);
    const end = new Date(course.endDate);
    if (today < start) return 'Upcoming';
    if (today > end) return 'Completed';
    return 'In Progress';
  };

  const activeCourses = enrolledCourses.filter(course => {
    if (!course.startDate || !course.endDate) return false;
    const today = new Date();
    const start = new Date(course.startDate);
    const end = new Date(course.endDate);
    return today >= start && today <= end;
  });

  const upcomingCourses = enrolledCourses.filter(course => {
    if (!course.startDate) return false;
    const today = new Date();
    const start = new Date(course.startDate);
    return start > today;
  }).sort((a, b) => new Date(a.startDate!).getTime() - new Date(b.startDate!).getTime());

  if (loading) {
    return (
      <DashboardComponent>
        <div className="text-center">
          <Spinner animation="border" variant="primary" />
          <p className="mt-2">Loading your course calendar...</p>
        </div>
      </DashboardComponent>
    );
  }

  if (error) {
    return (
      <DashboardComponent>
        <Alert variant="danger">{error}</Alert>
      </DashboardComponent>
    );
  }

  return (
    <DashboardComponent>
      <div className="dashboard-title mb-4">My Course Calendar</div>

      {enrolledCourses.length === 0 && completedCourses.length === 0 ? (
        <Alert variant="info">
          You haven't enrolled in any courses yet. Visit the course dashboard to browse and register for available courses.
        </Alert>
      ) : (
        <>
          {/* Summary Cards */}
          <Row className="mb-4">
            <Col md={4}>
              <Card className="text-center border-primary">
                <Card.Body>
                  <h3 className="text-primary">{activeCourses.length}</h3>
                  <p className="mb-0">Active Courses</p>
                </Card.Body>
              </Card>
            </Col>
            <Col md={4}>
              <Card className="text-center border-info">
                <Card.Body>
                  <h3 className="text-info">{upcomingCourses.length}</h3>
                  <p className="mb-0">Upcoming Courses</p>
                </Card.Body>
              </Card>
            </Col>
            <Col md={4}>
              <Card className="text-center border-success">
                <Card.Body>
                  <h3 className="text-success">{completedCourses.length}</h3>
                  <p className="mb-0">Completed Courses</p>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Calendar View */}
          <Card className="mb-4">
            <Card.Body>
              <CourseCalendar courses={[...enrolledCourses, ...completedCourses]} />
            </Card.Body>
          </Card>
        </>
      )}
    </DashboardComponent>
  );
};

export default CourseCalendarDashboard;
