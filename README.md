# 🚀 Postman Lite – API Testing Playground

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white)
![Axios](https://img.shields.io/badge/Axios-5A29E4?style=for-the-badge)

A lightweight **Postman-inspired API testing tool** built using **Vanilla JavaScript**, **Node.js**, and **Express.js**. It allows developers to create, send, save, and manage HTTP requests through an intuitive interface while bypassing browser CORS restrictions using a backend proxy server.

---

## 📖 Overview

Postman Lite provides a modern API testing experience directly in the browser.

The frontend allows users to construct API requests with custom methods, headers, query parameters, and request bodies. Since browsers restrict direct cross-origin requests, an Express.js proxy server forwards requests securely to external APIs and returns the response back to the frontend.

The application also supports request collections, environment variables, response visualization, JSON syntax highlighting, and local persistence using LocalStorage.

---

## ✨ Features

### 🌐 API Request Builder

- GET
- POST
- PUT
- PATCH
- DELETE
- HEAD
- OPTIONS
- QUERY

---

### 📦 Request Configuration

- Custom API URL
- Query Parameters
- Request Headers
- JSON Body
- Plain Text Body
- Form Data

---

### 📁 Collections

- Create collections
- Save requests
- Load saved requests
- Delete requests
- Delete collections

---

### 🌍 Environment Variables

Supports reusable variables such as

```text
{BASE_URL}
```

or

```text
{{BASE_URL}}
```

which are automatically replaced before sending requests.

---

### 📊 Response Viewer

Displays

- Response Body
- Response Headers
- Status Code
- Response Time
- Response Size

---

### 🎨 Developer Experience

- JSON Syntax Highlighting
- Dark Theme UI
- Toast Notifications
- Modal Dialogs
- Responsive Layout
- Automatic Content-Type Detection

---

### 💾 Local Persistence

Uses browser LocalStorage to store

- Collections
- Requests
- Environments
- Active Environment

No database required.

---

## 🏗️ Project Architecture

```text
               Browser
                   │
                   ▼
        Postman Lite Frontend
      (HTML + CSS + JavaScript)
                   │
         POST /api/proxy
                   │
                   ▼
      Express.js Proxy Server
          (Node.js + Axios)
                   │
                   ▼
         External REST APIs
```

---

## 🛠️ Tech Stack

### Frontend

- HTML5
- CSS3
- Vanilla JavaScript (ES6)

### Backend

- Node.js
- Express.js
- Axios
- CORS

### Storage

- Browser LocalStorage

---

## 📂 Project Structure

```text
Postman-Lite/
│
├── index.html
├── style.css
├── app.js
├── server.js
├── package.json
├── package-lock.json
└── README.md
```

---

## ⚙️ Installation

### Clone Repository

```bash
git clone https://github.com/your-username/postman-lite.git
```

Go inside the project

```bash
cd postman-lite
```

Install dependencies

```bash
npm install
```

---

## ▶️ Run Backend

```bash
node server.js
```

Server starts at

```text
http://localhost:5000
```

---

## ▶️ Run Frontend

Open

```text
index.html
```

using **Live Server** in VS Code or any local development server.

---

## 🔗 Backend API

### Health Check

```http
GET /api/health
```

Returns

```json
{
  "status": "ok",
  "service": "postman-lite-proxy"
}
```

---

### Proxy Endpoint

```http
POST /api/proxy
```

Example Request

```json
{
  "url": "https://jsonplaceholder.typicode.com/posts",
  "method": "GET",
  "headers": {},
  "params": {},
  "body": null
}
```

Example Response

```json
{
  "status": 200,
  "statusText": "OK",
  "headers": {},
  "data": {},
  "timeMs": 142,
  "sizeBytes": 1180
}
```

---

## 🚀 Future Improvements

- Authentication Support
- OAuth 2.0
- Bearer Tokens
- GraphQL Support
- WebSocket Testing
- File Upload Requests
- Import/Export Collections
- Request History
- cURL Import
- Code Snippet Generator
- Environment Export
- Folder-Based Collections
- Theme Switcher
- Request Runner

---

## 💡 Learning Outcomes

This project demonstrates practical knowledge of

- REST APIs
- HTTP Methods
- Express.js
- Axios
- CORS Handling
- Vanilla JavaScript
- State Management
- Local Storage
- JSON Processing
- DOM Manipulation
- Responsive UI Design
- Asynchronous Programming

---


## 👨‍💻 Author

**Sonam Kumari**

GitHub

https://github.com/sonambit12345-boop

LinkedIn

https://linkedin.com/in/sonam-kumari-1ab9b433a

---


# Postman Lite

## Home Page
![Home Page](images/homepage.png)

## Get Method Response
![Get Method Response](images/getMethod.png)

## Post Method Response
![Post Method Response](images/postMethod.png)

## Query Method Response
![Query Method Response](images/QueryMethod.png)

## Delete Method And Response
![Delete Method And Response](images/delete.png)
![Delete Method And Response](images/delete2.png)
