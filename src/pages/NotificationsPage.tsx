import { Alert, Badge, Button, Container, Spinner } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import {
	useMarkAllNotificationsRead,
	useMarkNotificationRead,
	useMyNotifications,
} from "@/api/hooks/useNotifications";
import type { AppNotification } from "@/api/types";
import { purchaseDetailPath } from "@/router/paths";
import "./NotificationsPage.css";

const dateFormatter = new Intl.DateTimeFormat("es-AR", {
	dateStyle: "medium",
	timeStyle: "short",
});

function NotificationItem({
	notification,
	onRead,
	onOpenOrder,
}: {
	notification: AppNotification;
	onRead: (id: string) => void;
	onOpenOrder: (notification: AppNotification) => void;
}) {
	const isUnread = !notification.readAt;
	const hasOrder = typeof notification.data?.orderId === "string";

	return (
		<article className={`notification-card${isUnread ? " notification-card--unread" : ""}`}>
			<div className="notification-card__marker" aria-hidden="true" />
			<div className="notification-card__body">
				<div className="d-flex flex-wrap align-items-start gap-2">
					<h2 className="notification-card__title">{notification.title}</h2>
					{isUnread && (
						<Badge bg="danger" pill>
							Sin leer
						</Badge>
					)}
				</div>
				<p className="notification-card__copy">{notification.body}</p>
				{hasOrder && (
					<Button variant="link" className="p-0 mb-2" onClick={() => onOpenOrder(notification)}>
						Ver pedido
					</Button>
				)}
				<time className="notification-card__date" dateTime={notification.createdAt}>
					{dateFormatter.format(new Date(notification.createdAt))}
				</time>
			</div>
			{isUnread && (
				<Button variant="link" className="notification-card__read" onClick={() => onRead(notification._id)}>
					Marcar leída
				</Button>
			)}
		</article>
	);
}

export function NotificationsPage() {
	const notifications = useMyNotifications();
	const navigate = useNavigate();
	const markRead = useMarkNotificationRead();
	const markAllRead = useMarkAllNotificationsRead();
	const items = notifications.data?.items ?? [];

	return (
		<Container className="notifications-page py-4 py-md-5">
			<header className="notifications-page__header">
				<div>
					<p className="notifications-page__eyebrow">CENTRO DE AVISOS</p>
					<h1>Notificaciones</h1>
					<p className="text-body-secondary mb-0">
						Seguimiento de pedidos, entregas y beneficios de tu cuenta.
					</p>
				</div>
				{(notifications.data?.unread ?? 0) > 0 && (
					<Button
						variant="outline-secondary"
						onClick={() => markAllRead.mutate()}
						disabled={markAllRead.isPending}
					>
						{markAllRead.isPending ? "Actualizando…" : "Marcar todas como leídas"}
					</Button>
				)}
			</header>

			{notifications.isPending && (
				<div className="notifications-page__loading" aria-live="polite">
					<Spinner animation="border" role="status">
						<span className="visually-hidden">Cargando notificaciones…</span>
					</Spinner>
				</div>
			)}
			{notifications.isError && (
				<Alert variant="danger">No pudimos cargar tus notificaciones. {notifications.error.message}</Alert>
			)}
			{!notifications.isPending && !notifications.isError && items.length === 0 && (
				<div className="notifications-page__empty">
					<span className="notifications-page__empty-icon" aria-hidden="true">
						✓
					</span>
					<h2>Todo al día</h2>
					<p className="text-body-secondary mb-0">Todavía no tenés avisos nuevos.</p>
				</div>
			)}
			{items.length > 0 && (
				<section className="notification-list" aria-label="Historial de notificaciones">
					{items.map((notification) => (
						<NotificationItem
							key={notification._id}
							notification={notification}
							onRead={(id) => markRead.mutate(id)}
							onOpenOrder={(notification) => {
								if (!notification.readAt) markRead.mutate(notification._id);
								navigate(purchaseDetailPath(notification.data.orderId as string));
							}}
						/>
					))}
				</section>
			)}
		</Container>
	);
}
