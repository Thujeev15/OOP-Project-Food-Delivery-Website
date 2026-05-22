# Food Delivery Website

This project is split into two separate parts:

- [backend](backend) for the Java Spring Boot + MongoDB API
- [frontend](frontend) for the HTML, CSS, and JavaScript UI

## Run It

1. Run `./run-dev.sh` from the project root to start MongoDB and the backend together.
2. Open `http://localhost:8080` in your browser. The frontend and backend are served from the same port.
3. If you want to run them manually, start MongoDB on `mongodb://localhost:27017` and run the backend from [backend](backend) with `mvn spring-boot:run`.

## Demo Accounts

- Admin: `admin@foodhub.com` / `Admin@12345`
- User: `user@foodhub.com` / `User@12345`

## Features

- Customer registration and login
- Food browsing and booking
- User dashboard with order tracking
- Admin dashboard for food, users, orders, and reviews
- Responsive professional UI
