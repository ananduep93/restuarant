export const demo='Private demo · AI imagery · Test orders only'
export const people=['Maya Test','Arun Test','Sam Test']
export const phones=['0000000001','0000000002','0000000003']
export const addresses=['12 Sample Street, Demo City','8 Fictional Road, Demo City']
export const services=['Takeaway','Dine-in','Delivery']
export const slots=['12:30 PM','1:00 PM','1:30 PM','2:00 PM','6:30 PM','7:00 PM']
export const nextStatus=(status,service)=>({Received:'Accepted',Accepted:'Preparing',Preparing:'Ready',Ready:service==='Delivery'?'Out for delivery':'Completed','Out for delivery':'Completed'})[status]

