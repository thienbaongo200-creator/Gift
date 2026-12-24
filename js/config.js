/* =====================================================================
   1) CẤU HÌNH – CHỈ CẦN SỬA Ở ĐÂY
   ===================================================================== */
const GIFT_CONFIG = {
  friendName: "Bạn Hà",                        // Tên người nhận
  senderName: "Người luôn trân trọng bạn", // Tên bạn
  birthDate:  "2005-12-25",                // Ngày sinh: "NĂM-THÁNG-NGÀY" 

// Lời chúc chung cho Giáng Sinh + Sinh Nhật (bản gọn)
  greeting: `Gửi {friendName},

Giáng Sinh an lành và sinh nhật vui vẻ nha. Mùa lễ hội rực rỡ thật, nhưng chỉ mong tuổi mới của bớt áp lực hơn, có lúc được nghỉ ngơi đúng nghĩa.

Tui biết bạn giỏi nhưng đôi khi cũng sẽ yếu lòng và ngang bướng cỡ nào — mấy đoạn mông lung cứ chậm lại một nhịp, rồi bạn cũng sẽ tự gỡ được hết thôi. ✨`,

  secretWish: `Nói thật lòng một chút:

Dù chuyện cũ đã qua thì những gì từng có giữa mình vẫn là một phần kỷ niệm đẹp. Mong bạn luôn vững vàng, và dù sau này ở vị trí nào, mình vẫn mong bạn sống đủ vui và gặp nhiều điều tử tế. 🤍`,
  
musicSrc: "./assets/Last Christmas.mp4",          // Nhạc nền (đặt file cạnh index.html, trong thư mục assets)

  // Ảnh kỷ niệm: để [] thì thẻ "Kỷ niệm" tự ẩn.
  // Ví dụ: [{ src: "./assets/anh1.jpg", caption: "Đà Lạt" }]
  photos: []
};
