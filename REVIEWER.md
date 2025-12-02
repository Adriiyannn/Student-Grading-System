# Student AI Grading System - Presentation Reviewer

## Project Overview
A modern web application for managing student grades with AI-powered analytics, built for educational institutions to streamline grading processes.

## Key Features

### 🎓 Student Management
- Add, edit, and delete student records
- Search functionality by name, student number, or course
- Year level tracking (1-5)
- Course and personal information management

### 📚 Subject Management
- CRUD operations for subjects
- Instructor assignment
- Subject code and name tracking
- Automatic cleanup of related grades when subjects are deleted

### 📊 Grades Management
- Comprehensive grading system (1.0-5.0 scale)
- Four grading periods: Prelim, Midterm, Semi-Finals, Finals
- Automatic GPA calculation
- Pass/Fail status determination (≤3.0 = Pass)

### 🤖 AI Analytics
- Gemini AI integration for performance analysis
- Automated student performance reports
- Classification of passed/failed students
- Detailed class performance summaries

### 📄 PDF Generation
- Professional grade sheet export
- Complete grading system legend
- Formatted tables with student details
- Ready for printing and distribution

## Technical Stack

### Frontend
- **React 19** - Modern UI framework
- **Vite** - Fast build tool and dev server
- **React Router** - Client-side routing
- **Tailwind CSS** - Utility-first styling
- **React Hot Toast** - User notifications

### Backend & Database
- **Supabase** - PostgreSQL database with real-time capabilities
- **Supabase Client** - JavaScript SDK for database operations

### AI Integration
- **Google Gemini AI** - Advanced language model for analytics
- Custom prompts for educational grading analysis

### Additional Libraries
- **jsPDF** - PDF document generation
- **@react-pdf/renderer** - Advanced PDF rendering
- **Google Generative AI** - AI model integration

## Architecture Highlights

### Component Structure
- Modular page components (Landing, Students, Subjects, Grades)
- Reusable Layout component with responsive sidebar
- Clean separation of concerns

### State Management
- React hooks for local state management
- Real-time data fetching from Supabase
- Optimistic UI updates with loading states

### Data Flow
- Direct database operations via Supabase
- Error handling with user-friendly toast notifications
- Data validation and type checking

## Security Considerations
- Supabase Row Level Security (RLS) enabled
- Environment variables for API keys
- Client-side validation with server-side enforcement

## Performance Features
- Lazy loading of data
- Optimized re-renders with React hooks
- Efficient PDF generation
- Responsive design for mobile and desktop

## Future Enhancements
- User authentication and role-based access
- Bulk import/export functionality
- Advanced analytics dashboard
- Mobile app companion
- Integration with learning management systems

## Presentation Points
1. **Problem**: Manual grading is time-consuming and error-prone
2. **Solution**: Automated system with AI insights
3. **Technology**: Modern web stack with AI integration
4. **Impact**: Improved efficiency and data-driven decisions
5. **Scalability**: Cloud-based architecture ready for growth

---
*Developed by Jenard Lazaga - Student AI Grading System*
