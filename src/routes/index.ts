import { Router } from 'express';

const router = Router();

const moduleRoutes: { path: string; route: Router }[] = [
    // { path: '/users', route: UserRoutes },
    // { path: '/donations', route: DonationRoutes },
];

moduleRoutes.forEach((route) => router.use(route.path, route.route));

export default router;
