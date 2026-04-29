"use client"

// src/components/manage/ClassDetail/CreateScheduleModal.tsx
import { useEffect, useState } from "react"
import { Modal, Form, Input, DatePicker, Select, Spin } from "antd"
import dayjs, { formatDateForApi } from "../../../lib/dayjs"
import type { CreateScheduleRequest } from "../../../types/schedule"
import type { Room } from "../../../types/room"
import { filterRoomsService } from "../../../services/roomService"

interface CreateScheduleModalProps {
  visible: boolean
  onClose: () => void
  onSubmit: (data: CreateScheduleRequest) => Promise<void>
  classId: number
  initialDate?: dayjs.Dayjs
}

const CreateScheduleModal = ({ visible, onClose, onSubmit, classId, initialDate }: CreateScheduleModalProps) => {
  const [form] = Form.useForm()
  const [rooms, setRooms] = useState<Room[]>([])
  const [loadingRooms, setLoadingRooms] = useState(false)

  // Fetch danh sách phòng học khi modal mở
  useEffect(() => {
    if (visible) {
      const fetchRooms = async () => {
        setLoadingRooms(true)
        try {
          const response = await filterRoomsService({ isActive: true, isDelete: false })
          setRooms(response.data)
        } catch (error) {
          console.error("Failed to fetch rooms:", error)
        } finally {
          setLoadingRooms(false)
        }
      }
      fetchRooms()
    }
  }, [visible])

  useEffect(() => {
    if (visible) {
      if (initialDate) {
        form.setFieldsValue({
          date: initialDate,
        })
      } else {
        form.resetFields()
      }
    }
  }, [visible, initialDate, form])

  const handleOk = async () => {
    try {
      const values = await form.validateFields()
      // Tạo datetime với local time, rồi convert sang UTC để gửi lên BE
      const startDateTime = dayjs(values.date)
        .hour(values.startTime.hour())
        .minute(values.startTime.minute())
        .second(0)
      const endDateTime = dayjs(values.date)
        .hour(values.endTime.hour())
        .minute(values.endTime.minute())
        .second(0)

      const payload: CreateScheduleRequest = {
        title: values.title,
        startAt: formatDateForApi(startDateTime),
        endAt: formatDateForApi(endDateTime),
        roomId: values.roomId,
        classId,
      }

      await onSubmit(payload)
      form.resetFields()
      onClose()
    } catch (error) {
      console.error("Failed to create schedule:", error)
    }
  }

  return (
    <Modal
      title="Tạo lịch học mới"
      open={visible}
      onOk={handleOk}
      onCancel={onClose}
      okText="Tạo"
      cancelText="Hủy"
      destroyOnClose
    >
      <Form form={form} layout="vertical" name="createScheduleForm">
        <Form.Item
          name="title"
          label="Tiêu đề buổi học"
          rules={[{ required: true, message: "Vui lòng nhập tiêu đề!" }]}
        >
          <Input placeholder="Ví dụ: Buổi học số 1" />
        </Form.Item>

        <Form.Item name="date" label="Ngày học" rules={[{ required: true, message: "Vui lòng chọn ngày học!" }]}>
          <DatePicker style={{ width: "100%" }} format="DD/MM/YYYY" />
        </Form.Item>

        <Form.Item
          name="startTime"
          label="Giờ bắt đầu"
          rules={[{ required: true, message: "Vui lòng chọn giờ bắt đầu!" }]}
        >
          <DatePicker.TimePicker style={{ width: "100%" }} format="HH:mm" minuteStep={15} />
        </Form.Item>

        <Form.Item
          name="endTime"
          label="Giờ kết thúc"
          rules={[{ required: true, message: "Vui lòng chọn giờ kết thúc!" }]}
        >
          <DatePicker.TimePicker style={{ width: "100%" }} format="HH:mm" minuteStep={15} />
        </Form.Item>

        <Form.Item name="roomId" label="Phòng học" rules={[{ required: true, message: "Vui lòng chọn phòng học!" }]}>
          <Select
            placeholder="Chọn phòng học"
            loading={loadingRooms}
            notFoundContent={loadingRooms ? <Spin size="small" /> : "Không có phòng học"}
            showSearch
            optionFilterProp="children"
            filterOption={(input, option) =>
              (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
            }
          >
            {rooms.map((room) => (
              <Select.Option key={room.id} value={room.id}>
                {room.name} {room.description ? `- ${room.description}` : ''}
              </Select.Option>
            ))}
          </Select>
        </Form.Item>
      </Form>
    </Modal>
  )
}

export default CreateScheduleModal
