// Sample records so the site works on first load. All residents are fictional.
import { today, thisMonth, uid, splitAmount } from '../utils/storage'

const monthsAgo = (n, day = 5) => {
  const d = new Date()
  return today(new Date(d.getFullYear(), d.getMonth() - n, day))
}

export function createSeed() {
  const rooms = [
    ['101', 'Ground', 2, 7500, 1240], ['102', 'Ground', 3, 6000, 2185], ['201', '1st', 2, 8000, 980],
    ['202', '1st', 3, 6500, 1610], ['301', '2nd', 2, 7500, 455], ['302', '2nd', 3, 6000, 720],
  ].map(([number, floor, type, rent, meter]) => ({ id: `room-${number}`, number, floor, type, rent, meter }))

  const tenants = [
    ['Aman Sample', '101', 1], ['Rohit Sample', '101', 2], ['Vikas Sample', '102', 1],
    ['Neeraj Sample', '201', 1], ['Karan Sample', '202', 1], ['Sahil Sample', '202', 2], ['Deepak Sample', '202', 3],
  ].map(([name, room, bed], i) => {
    const r = rooms.find((x) => x.number === room)
    return {
      id: `tenant-${i + 1}`, sample: true, roomId: r.id, bed, name,
      mobile: `00000 0000${i + 1}`, emergency: `00000 1000${i + 1}`,
      idType: i % 2 ? 'PAN' : 'Aadhaar', idNumber: `SAMPLE-${1000 + i}`, org: 'Sample Company / College',
      checkIn: monthsAgo(2 + (i % 4)), deposit: r.rent, rent: r.rent,
      status: 'Active', checkOut: '', notes: '',
    }
  })

  const month = thisMonth()
  const rent = tenants.slice(0, 4).map((t, i) => ({
    id: uid(), tenantId: t.id, month, amount: t.rent,
    payments: [{ id: uid(), amount: i === 3 ? 3000 : t.rent, mode: ['UPI', 'Cash', 'Bank Transfer', 'UPI'][i], date: today() }],
  }))

  const bills = ['room-101', 'room-202'].map((roomId) => {
    const room = rooms.find((r) => r.id === roomId)
    const occupants = tenants.filter((t) => t.roomId === roomId)
    const prev = room.meter - 96
    const total = 96 * 9
    const amounts = splitAmount(total, occupants.length)
    return {
      id: uid(), roomId, month, prev, curr: room.meter, rate: 9, total,
      shares: occupants.map((t, i) => ({
        tenantId: t.id, amount: amounts[i],
        payments: i === 0 ? [{ id: uid(), amount: amounts[i], mode: 'UPI', date: today() }] : [],
      })),
    }
  })

  const gallery = [
    ['exterior', 'Building exterior', 'Exterior'], ['room-2', '2-seater room', 'Rooms'],
    ['room-3', '3-seater room', 'Rooms'], ['wifi', 'Common study room', 'Amenities'],
    ['laundry', 'Laundry area', 'Amenities'],
  ].map(([file, title, category]) => ({ id: file, url: `./gallery/${file}.svg`, title, category }))

  return {
    version: 1,
    details: {
      name: 'Lotus PG',
      owner: 'Pradeep Chaudhary',
      phone: '+91 8802587934',
      email: 'pradeepayush1974@gmail.com',
      address: 'Lotus PG, N11, Rasoolpur Nawada, B Block, Sector 62, Noida, Uttar Pradesh 201309',
      plusCode: 'J999+HG Noida, Uttar Pradesh',
      mapsUrl: 'https://maps.app.goo.gl/gFCqrg1Hx7PuGPiA6',
      headline: 'Independent rooms in Sector 62, Noida. Your space, without the hassle.',
      rentNote: 'Electricity is billed separately by sub-meter.',
      deposit2: 8000,
      deposit3: 6000,
      notice: '',
    },
    rooms, tenants, rent, bills, gallery,
  }
}
