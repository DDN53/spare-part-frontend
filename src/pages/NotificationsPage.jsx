import React from 'react'
import Notifications from '../components/Notifications'

function NotificationsPage() {
  return (
    <div className='notifications-overlay'>
        <Notifications onUnreadChange={() => {}} />
    </div>
  )
}

export default NotificationsPage;