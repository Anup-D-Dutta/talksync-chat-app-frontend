import ChatHeader from "./ChatHeader";
import ChatList from "./ChatList";
import Friends from "../friends/Friends";

const ChatSidebar = ({
    activeTab,
    chats,
    selectedChat,
    onSelectChat,
    onNewChat,
    onNotification,
    notificationCount,
    refreshChats,
}) => {

    return (

        <div className="w-[380px] border-r flex flex-col">

            <ChatHeader
                onNewChat={onNewChat}
                onNotification={onNotification}
                notificationCount={notificationCount}
            />

            {
                activeTab === "chats" ? (

                    <ChatList
                        chats={chats}
                        selectedChat={selectedChat}
                        onSelectChat={onSelectChat}
                    />

                ) : (

                    <Friends
                        onSelectChat={onSelectChat}
                        refreshChats={refreshChats}
                    />

                )
            }

        </div>

    );

};

export default ChatSidebar;