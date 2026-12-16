# Invoice Flow – SaaS Invoice Generator

A modern, multi-user invoice management application that helps businesses create, customize, manage, and download professional invoices with ease.

🔗 **Live Demo:** [Try Invoice Flow](https://eclectic-darkblue-magpie-10.hostingersite.com)

## ✨ Features

- **User Authentication:** Secure sign-up and sign-in using Supabase Auth.
- **Business Onboarding:** Guided setup to configure business information.
- **Dashboard:** View invoice statistics, revenue insights, and recent activity.
- **Invoice Management:** Create, edit, delete, search, filter, and track invoices.
- **Custom Invoice Builder:** Add multiple line items, quantities, rates, taxes, and discounts.
- **PDF Export:** Generate and download professional invoices.
- **Client Management:** Save and manage reusable client information.
- **Service Management:** Store frequently used services and pricing.
- **Customization:** Choose from multiple invoice templates, accent colors, and currencies.
- **Multi-language Support:** English, Spanish, French, and German.
- **Dark & Light Mode:** Switch between themes.
- **Responsive Design:** Designed for desktop and mobile screens.
- **Multi-user Workspace:** Each authenticated user has their own data.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React 19 | Frontend development |
| TypeScript | Type safety |
| Vite | Development and build tooling |
| Tailwind CSS v4 | Styling |
| Lucide React | Icons |
| Supabase Auth | User authentication |
| Supabase PostgreSQL | Database |
| Supabase Storage | Business logo storage |
| jsPDF | PDF invoice generation |
| Hostinger | Deployment |

## 🏗️ Application Architecture

Invoice Flow uses a React-based frontend connected to Supabase services.

- **Frontend:** React, TypeScript, Vite, and Tailwind CSS.
- **Authentication:** Supabase Auth manages user accounts and sessions.
- **Database:** PostgreSQL stores profiles, business details, clients, services, and invoices.
- **Security:** Row Level Security (RLS) policies restrict access to user-specific data.
- **Storage:** Supabase Storage handles business logos.
- **PDF Generation:** jsPDF generates downloadable invoices.

## 🚀 Getting Started

### Prerequisites

- Node.js and npm
- A Supabase account
- Access to the project source code

### Installation

1. Clone the repository:

   ```bash
   git clone YOUR_GITHUB_REPOSITORY_URL
   ```

2. Navigate to the project folder:

   ```bash
   cd YOUR_PROJECT_FOLDER
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Create a `.env` file in the root directory:

   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

## 🔐 Security

- Supabase Authentication for user access.
- PostgreSQL Row Level Security for data isolation.
- Environment variables for project configuration.
- Never expose Supabase service-role keys or private credentials in the frontend or public repository.

## 📌 Project Goals

The goal of Invoice Flow is to simplify invoice creation and management through an intuitive interface, reusable business data, customizable invoice templates, and secure multi-user functionality.

## 👩‍💻 Development

This project was developed using an AI-assisted workflow with Google AI Studio, integrated with Supabase for backend services and deployed using Hostinger.

The project also provided hands-on experience with frontend development, authentication, database integration, application deployment, and debugging.

---

**Invoice Flow** — Making invoicing simpler, smarter, and more organized.
## 📄 License

This project is licensed under the MIT License.
See the [LICENSE](LICENSE) file for details.
